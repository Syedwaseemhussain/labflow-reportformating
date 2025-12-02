// invoice.schema.ts
import { generateLabFlowInvoiceNumber } from '@/shared/common/utils/labflow-invoice-number';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { BillingCycle, BillingPlan } from '../enums/billing.enums';

export enum InvoiceStatus {
    GENERATED = 'generated',
    SENT = 'sent',
    PAID = 'paid',
    OVERDUE = 'overdue',
    CANCELLED = 'cancelled'
}

export enum PaymentMethod {
    MANUAL = 'manual',
    BANK_TRANSFER = 'bank_transfer',
    CARD = 'card',
    CASH = 'cash',
    EASYPAISA = 'easypaisa',
    JAZZCASH = 'jazzcash'
}

// ✅ Query Helpers Interface
export interface InvoiceQueryHelpers {
    notDeleted(): any;
    onlyDeleted(): any;
    withDeleted(): any;
}

export type InvoiceDocument = Invoice & Document;

@Schema({
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
})
export class Invoice {
    @Prop({
        type: MongooseSchema.Types.ObjectId,
        ref: 'Lab',
        required: true,
        index: true
    })
    lab: Types.ObjectId;

    @Prop({ required: true })
    labName: string;

    @Prop({
        type: MongooseSchema.Types.ObjectId,
        ref: 'User',
        required: true
    })
    createdBy: Types.ObjectId; // ✅ Admin user who generated invoice

    @Prop({ required: true, unique: true })
    invoiceNumber: string;

    @Prop({ enum: Object.values(BillingPlan), required: true })
    plan: BillingPlan;

    @Prop({ enum: Object.values(BillingCycle), required: true })
    billingCycle: BillingCycle;

    @Prop({ required: true, min: 0 })
    amount: number;

    // ✅ Pricing Breakdown
    @Prop({ type: Object, required: true })
    pricing: {
        basePrice: number;
        planPrice: number;
        finalAmount: number;
        taxAmount: number;
    };

    // ✅ Discount Details (Updated for manual + cycle discounts)
    @Prop({ type: Object, required: false })
    discountDetails?: {
        manualDiscount?: {
            type: 'percentage' | 'fixed';
            value: number;
            reason?: string;
        };
        cycleDiscount?: {
            type: 'percentage';
            value: number;
            reason?: string;
        };
        totalDiscount: number;
    };

    @Prop({ enum: Object.values(InvoiceStatus), default: InvoiceStatus.GENERATED })
    status: InvoiceStatus;

    @Prop({ enum: Object.values(PaymentMethod), default: PaymentMethod.MANUAL })
    paymentMethod: PaymentMethod;

    @Prop({ required: true })
    dueDate: Date;

    @Prop()
    paidAt: Date;

    @Prop()
    transactionId: string;

    @Prop()
    notes: string;

    @Prop()
    deletedAt?: Date;

    // ✅ Reference to billing record
    @Prop({
        type: MongooseSchema.Types.ObjectId,
        ref: 'Billing',
        required: true
    })
    billing: Types.ObjectId;
}

export const InvoiceSchema = SchemaFactory.createForClass(Invoice);

// ✅ Indexes
InvoiceSchema.index({ invoiceNumber: 1 }, { unique: true });
InvoiceSchema.index({ lab: 1, createdAt: -1 });
InvoiceSchema.index({ lab: 1, status: 1 });
InvoiceSchema.index({ status: 1, dueDate: 1 });
InvoiceSchema.index({ createdBy: 1 });
InvoiceSchema.index({ billing: 1 });
InvoiceSchema.index({ dueDate: 1 });
InvoiceSchema.index({ createdAt: -1 });
InvoiceSchema.index({ deletedAt: 1 });

// ✅ Virtuals
InvoiceSchema.virtual('isOverdue').get(function () {
    return this.status === InvoiceStatus.OVERDUE ||
        (this.status === InvoiceStatus.GENERATED && new Date() > this.dueDate);
});

InvoiceSchema.virtual('daysUntilDue').get(function () {
    if (!this.dueDate) return null;
    const due = new Date(this.dueDate);
    const today = new Date();
    const diffTime = due.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// ✅ Query Helpers
(InvoiceSchema as any).query.notDeleted = function () {
    return this.where({ deletedAt: { $exists: false } });
};

(InvoiceSchema as any).query.onlyDeleted = function () {
    return this.where({ deletedAt: { $exists: true } });
};

(InvoiceSchema as any).query.withDeleted = function () {
    return this;
};

// ✅ Methods
(InvoiceSchema as any).methods.softDelete = function () {
    this.deletedAt = new Date();
    return this.save();
};

(InvoiceSchema as any).methods.restore = function () {
    this.deletedAt = undefined;
    return this.save();
};

// ✅ Pre-save hook for invoice number generation
InvoiceSchema.pre<InvoiceDocument>('save', async function (next) {
    if (this.isNew && !this.invoiceNumber) {
        const InvoiceModel = this.constructor as any;
        try {
            // Lab document fetch karo with proper typing
            const labDoc = await this.model('Lab').findById(this.lab).select('shortCode name').exec() as any;

            if (!labDoc) {
                return next(new Error('Lab not found'));
            }

            // Use shortCode if available, otherwise generate from name
            const labShortCode = labDoc.shortCode ||
                labDoc.name?.substring(0, 3).toUpperCase().replace(/\s/g, '') || 'LAB';

            this.invoiceNumber = await generateLabFlowInvoiceNumber(
                InvoiceModel,
                labShortCode,
                'LabFlow'
            );
        } catch (err) {
            return next(err);
        }
    }
    next();
});
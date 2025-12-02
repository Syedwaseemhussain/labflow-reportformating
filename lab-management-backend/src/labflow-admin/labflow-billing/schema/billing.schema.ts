import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { BillingPlan, BillingCycle, BillingStatus } from '../enums/billing.enums';
import { generateInvoiceNumber } from '@/shared/common/utils/helpers';


// ✅ Query Helpers Interface Define Karen
export interface BillingQueryHelpers {
    notDeleted(): any;
    onlyDeleted(): any;
    withDeleted(): any;
}

export type BillingDocument = Billing & Document;

@Schema({
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
})
export class Billing {
    @Prop({
        type: MongooseSchema.Types.ObjectId,
        required: true,
        index: true,
    })
    lab: Types.ObjectId;

    @Prop({ required: true })
    labName: string;

    @Prop({ enum: Object.values(BillingPlan), required: true })
    plan: BillingPlan;

    @Prop({ required: true, min: 0 })
    planPrice: number;

    @Prop({ required: true, min: 0 })
    amount: number;

    @Prop({ enum: Object.values(BillingStatus), default: BillingStatus.ACTIVE })
    status: BillingStatus;

    @Prop({ enum: Object.values(BillingCycle), required: false })
    billingCycle: BillingCycle;

    @Prop({ required: true })
    nextBillingDate: Date;

    @Prop()
    lastPaymentDate: Date;

    @Prop({ default: 'manual' })
    paymentMethod: string;

    @Prop()
    transactionId: string;

    @Prop()
    paidAt: Date;

    @Prop({ default: 0 })
    taxAmount: number;

    @Prop({ type: Object, required: false })
    discountDetails?: {
        manualDiscount?: {
            type: 'percentage' | 'fixed';
            value: number;
            reason?: string;
            couponCode?: string;
        };
        cycleDiscount?: {
            type: 'percentage';
            value: number;
            reason?: string;
        };
        totalDiscount: number;
    };
    @Prop()
    notes: string;

    @Prop()
    deletedAt?: Date;

    @Prop()
    trialEndsAt?: Date;
}

// ✅ Schema Create Karen with Query Helpers
export const BillingSchema = SchemaFactory.createForClass(Billing);

// ✅ Indexes
BillingSchema.index({ lab: 1, createdAt: -1 });
BillingSchema.index({ lab: 1, status: 1 });
BillingSchema.index({ status: 1, nextBillingDate: 1 });
BillingSchema.index({ plan: 1, status: 1 });
BillingSchema.index({ billingCycle: 1, status: 1 });
BillingSchema.index({ deletedAt: 1 });
BillingSchema.index({ createdAt: -1 });
BillingSchema.index({ updatedAt: -1 });
BillingSchema.index({ nextBillingDate: 1 });
BillingSchema.index({ lastPaymentDate: 1 });
BillingSchema.index({ plan: 1 });
BillingSchema.index({ billingCycle: 1 });
BillingSchema.index({ status: 1 });

// ✅ Virtuals
BillingSchema.virtual('isActive').get(function () {
    return this.status === BillingStatus.PAID && this.nextBillingDate > new Date();
});

BillingSchema.virtual('daysUntilDue').get(function () {
    if (!this.nextBillingDate) return null;
    const due = new Date(this.nextBillingDate);
    const today = new Date();
    const diffTime = due.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

BillingSchema.virtual('totalAmount').get(function () {
    const totalDiscount = this.discountDetails?.totalDiscount || 0;
    return this.amount + (this.taxAmount || 0) - totalDiscount;
});


BillingSchema.virtual('isTrialExpired').get(function () {
    if (!this.trialEndsAt) return false;
    return new Date() > this.trialEndsAt;
});

// ✅ Query Helpers (TypeScript ke liye manually define karen)
(BillingSchema as any).query.notDeleted = function () {
    return this.where({ deletedAt: { $exists: false } });
};

(BillingSchema as any).query.onlyDeleted = function () {
    return this.where({ deletedAt: { $exists: true } });
};

(BillingSchema as any).query.withDeleted = function () {
    return this;
};

// ✅ Methods
(BillingSchema as any).methods.softDelete = function () {
    this.deletedAt = new Date();
    return this.save();
};

(BillingSchema as any).methods.restore = function () {
    this.deletedAt = undefined;
    return this.save();
};

// ✅ Pre-save middleware
BillingSchema.pre('save', function (next) {
    if (this.isNew && this.plan === BillingPlan.TRIAL && !this.trialEndsAt) {
        const trialEnds = new Date();
        trialEnds.setDate(trialEnds.getDate() + 30);
        this.trialEndsAt = trialEnds;
    }
    next();
});



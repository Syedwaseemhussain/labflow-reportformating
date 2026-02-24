// src/modules/doctor-commissions/schemas/doctor-commission-payment.schema.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type DoctorCommissionPaymentDocument =
    DoctorCommissionPayment & Document;

@Schema({
    timestamps: true,
    collection: 'doctorcommissionpayments'
})
export class DoctorCommissionPayment {

    // ============ REFERENCES ============

    @Prop({ type: Types.ObjectId, ref: 'Doctor', required: true, index: true })
    doctorId: Types.ObjectId;

    @Prop({ type: Types.ObjectId, ref: 'Lab', required: true, index: true })
    labId: Types.ObjectId;

    // ============ PAYMENT INFO ============

    @Prop({ required: true, min: 0 })
    amount: number;

    @Prop({ required: true })
    paymentDate: Date;

    @Prop({
        type: String,
        required: [true, 'Payment method is required'],
        trim: true
    })
    paymentMethod: string;

    @Prop()
    referenceNumber?: string;

    @Prop()
    notes?: string;


    // ============ STATUS ============

    @Prop({
        type: String,
        enum: ['paid', 'void'],
        default: 'paid',
        index: true
    })
    status: string;

    // ============ AUDIT ============

    @Prop({ type: Types.ObjectId, ref: 'User' })
    paidBy?: Types.ObjectId;
}

export const DoctorCommissionPaymentSchema =
    SchemaFactory.createForClass(DoctorCommissionPayment);

// ============ INDEXES ============

// Doctor payment history
DoctorCommissionPaymentSchema.index({
    labId: 1,
    doctorId: 1,
    paymentDate: -1
});

// Lab-level reporting
DoctorCommissionPaymentSchema.index({
    labId: 1,
    paymentDate: -1
});

DoctorCommissionPaymentSchema.index({
    labId: 1,
    doctorId: 1,
    status: 1,
    paymentDate: -1
});
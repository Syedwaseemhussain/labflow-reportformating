// src/labflow-admin/labflow-billing/schema/laflow-invoice-counter.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true, collection: 'labflow_invoice_counters' })
export class LabFlowInvoiceCounter extends Document {
    @Prop({ type: String, required: true, unique: true })
    labShortCode: string;

    @Prop({ type: String, required: true })
    labId: string;

    @Prop({ type: Number, default: 0 })
    sequence: number;

    @Prop({ type: String })
    lastInvoiceNumber?: string;

    @Prop({ type: Date })
    lastGeneratedAt?: Date;
}

export const LabFlowInvoiceCounterSchema = SchemaFactory.createForClass(LabFlowInvoiceCounter);
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CommissionRecordDocument = CommissionRecord & Document;

@Schema({ collection: 'commission_records', timestamps: true })
export class CommissionRecord {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  partnerId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true, index: true })
  labId: Types.ObjectId;

  @Prop({ required: true })
  period: string; // e.g. "2026-03"

  @Prop({ type: Number, default: 0 })
  billingAmount: number;

  @Prop({ type: Number, required: true })
  commissionRate: number;

  @Prop({ type: Number, default: 0 })
  commissionAmount: number;

  @Prop({ type: String, enum: ['Pending', 'Paid'], default: 'Pending' })
  status: string;

  @Prop()
  paidAt: Date;

  @Prop()
  calculatedAt: Date;
}

export const CommissionRecordSchema = SchemaFactory.createForClass(CommissionRecord);
CommissionRecordSchema.index(
  { partnerId: 1, labId: 1, period: 1 },
  { unique: true },
);
CommissionRecordSchema.index({ partnerId: 1, status: 1 });

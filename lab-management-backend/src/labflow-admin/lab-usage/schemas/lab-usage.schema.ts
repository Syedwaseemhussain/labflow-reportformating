import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ collection: 'lab_usage_stats', timestamps: true })
export class LabUsage {
  @Prop({ required: true, index: true, unique: true, type: Types.ObjectId })
  labId: Types.ObjectId;

  @Prop({ type: Number, default: 0 })
  definedTestsCount: number;

  @Prop({ type: Number, default: 0 })
  patientsCount: number;

  @Prop({ type: Number, default: 0 })
  performedTestsCount: number;

  @Prop({ type: Number, default: 0 })
  reportsCount: number;

  @Prop({ type: Number, default: 0 })
  invoicesCount: number;

  @Prop({ type: Number, default: 0 })
  apiCallsTotal: number;

  @Prop({ type: Number, default: 0 })
  totalDocuments: number;

  @Prop({ type: Number, default: 0 })
  storageMB: number;

  @Prop({ index: true })
  calculatedAt: Date;
}

export const LabUsageSchema = SchemaFactory.createForClass(LabUsage);
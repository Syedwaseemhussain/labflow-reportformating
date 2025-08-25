import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types, Model } from 'mongoose';

interface InventoryStock extends Document {
  size: string;
  volumePerContainer: number;
  unit: string;
  // Add other fields you need from InventoryStock
}

@Schema({ timestamps: true })
export class StockConsumption {
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
  labId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'InventoryStock', required: true })
  batchId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'InventoryItem', required: true })
  itemId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'StockIssue', required: true })
  issuanceId: Types.ObjectId;

  @Prop({ required: true, min: 0 })
  quantity: number;

  @Prop()
  volumeConsumed?: number;

  @Prop({ required: true })
  unit: string;

  @Prop({ type: String, required: true, enum: ["sample-collection", "test-perform", "retest", 'quick-consume', 'manual'] })
  phase: string;   // <<--- ESSENTIAL

  @Prop({ type: Types.ObjectId, ref: 'SampleCollection' })
  sampleCollectionId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Patient' })
  patientId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'LabTest' })
  testId?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  consumedBy: Types.ObjectId;

  @Prop({ required: true })
  consumptionDate: Date;

  @Prop({ type: String })
  reason?: string;

}
export const StockConsumptionSchema = SchemaFactory.createForClass(StockConsumption);
export type StockConsumptionDocument = StockConsumption & Document;

StockConsumptionSchema.index({ labId: 1, phase: 1, consumptionDate: -1 }); // Most common filter
StockConsumptionSchema.index({ itemId: 1 });
StockConsumptionSchema.index({ testId: 1 });
StockConsumptionSchema.index({ patientId: 1 });
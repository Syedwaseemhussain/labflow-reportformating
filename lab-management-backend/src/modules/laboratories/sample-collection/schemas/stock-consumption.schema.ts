import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';


@Schema({ timestamps: true })
export class StockConsumption {
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
  labId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'InventoryStock', required: true })
  batchId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'InventoryItem', required: true })
  itemId: Types.ObjectId;

  /*@Prop({ type: String, required: true })
  size: string;*/

  @Prop({ required: true })
  quantity: number;

  @Prop({ required: true })
  unit: string;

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

  // Any audit fields you want
}

export const StockConsumptionSchema = SchemaFactory.createForClass(StockConsumption);
export type StockConsumptionDocument = StockConsumption & Document;

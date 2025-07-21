import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class LabActiveStock extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true, index: true })
  labId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'InventoryItem', required: true, index: true })
  itemId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'InventoryStock', required: true, index: true })
  batchId: Types.ObjectId;

  @Prop({ required: true })
  quantity: number;

  @Prop()
  unit: string;

  @Prop()
  issuedTo: string;

  @Prop()
  issuedBy: string;

  @Prop()
  receivedDate: Date;

  @Prop()
  expiryDate: Date;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  approvedBy?: Types.ObjectId;

  @Prop()
  approvedAt?: Date;


  @Prop({ type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' })
  status: 'pending' | 'approved' | 'rejected';

}

export const LabActiveStockSchema = SchemaFactory.createForClass(LabActiveStock);
LabActiveStockSchema.index({ labId: 1, itemId: 1, batchNumber: 1 });
export type LabActiveStockDocument = LabActiveStock & Document;
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

// Correction subdocument
@Schema({ _id: false })
export class CorrectionEntry {
  @Prop({ type: String,
  enum: ['correction', 'adjustment', 'rejection', 'damage', 'missing', 'partial_rejection'], default: 'correction' })
  type: string;

  @Prop()
  name: string;

  @Prop({ type: Date, default: () => new Date() })
  date: Date;

  @Prop({ required: true })
  quantity: number;

  @Prop({ required: true })
  unit: string;

  @Prop()
  remarks?: string;



  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  correctedBy: Types.ObjectId;



}
export const CorrectionEntrySchema = SchemaFactory.createForClass(CorrectionEntry);

// --------------StockIssue--------------//

@Schema({ timestamps: true })
export class StockIssue {
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
  labId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'InventoryStock', required: true })
  batchId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'InventoryItem', required: true })
  itemId: Types.ObjectId;

  @Prop({ type: String, required: true })
  size: string;

  @Prop({ required: true })
  quantity: number;

  @Prop({ required: true })
  unit: string;

  @Prop()
  volumeIssued?: number; // always in ml


  @Prop({ required: true })
  issuedTo: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  issuedBy: Types.ObjectId;


  @Prop({ required: true })
  issueDate: Date;

  @Prop({ required: true })
  expiryDate: Date;

  @Prop()
  remarks?: string;

  @Prop()
  approvalLog?: string;

  @Prop({ type: String, enum: ['total','boxes'] })
  entryMode?: 'total'|'boxes';

  @Prop()
  numberOfBoxes?: number;

  @Prop()
  unitsPerBox?: number;

  @Prop({ type: [CorrectionEntrySchema], default: [] })
  corrections: CorrectionEntry[];


  @Prop({ type: String, enum: ['pending', 'approved', 'rejected', 'partial_rejection'], default: 'pending' })
  status: 'pending' | 'approved' | 'rejected' | 'partial_rejection';


  @Prop({ type: String, enum: ['correction', 'adjustment', 'rejection', 'damage', 'missing', 'partial_rejection'], default: 'correction' })
  type: string;



  @Prop({ type: Types.ObjectId, ref: 'User' })
  actionBy?: Types.ObjectId;

  @Prop()
  actionAt?: Date;

}

export type StockIssueDocument = StockIssue & Document;
export const StockIssueSchema = SchemaFactory.createForClass(StockIssue);

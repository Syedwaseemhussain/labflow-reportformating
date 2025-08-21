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

@Schema({ timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true }, })
export class StockIssue {
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
  labId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'InventoryStock', required: true })
  batchId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'InventoryItem', required: true })
  itemId: Types.ObjectId;

  // containers/units issued (boxes, bottles, kits, or total units)
  @Prop({ required: true , min: 1})
  quantity: number;

 // unit from InventoryItem (e.g. ml, pcs, tests, etc.)
  @Prop({ required: true })
  unit: string;

  @Prop({ type: String, enum: ['total', 'boxes', 'bottles', 'kits'] })
  entryMode?: 'total' | 'boxes' | 'bottles' | 'kits';

 // ml per bottle / tests per kit / units per box
   @Prop({
     type: Number,
     required: function (this: StockIssue) { return this.entryMode !== 'total'; }
   })
   sizePerUnit?: number;

   // normalized total = quantity * sizePerUnit (or = quantity when 'total')
   @Prop()
   totalBaseUnitsIssued?: number;

  @Prop({ required: true })
  issuedTo: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  issuedBy: Types.ObjectId;


  @Prop({ required: true })
  issueDate: Date;

  // batch snapshots (never from client)
    @Prop() batchNumber?: string;
    @Prop() batchExpiry?: Date;

   @Prop()
   remarks?: string;

   @Prop()
   approvalLog?: string;



  @Prop({
        type: Number,
        // only required when entryMode is 'bottles'
        required: function (this: StockIssue) { return this.entryMode === 'bottles'; },
        min: 0,
      })
      volumePerBottle?: number;

      @Prop({
        type: Number,
        required: function (this: StockIssue) { return this.entryMode === 'bottles'; },
        min: 0,
      })
      numberOfBottles?: number;

      /** Fields for entryMode='kits' */
      @Prop({
        type: Number,
        required: function (this: StockIssue) { return this.entryMode === 'kits'; },
        min: 0,
      })
      numberOfKits?: number;

      @Prop({
        type: Number,
        required: function (this: StockIssue) { return this.entryMode === 'kits'; },
        min: 0,
      })
      testsPerKit?: number;

      /** Fields for entryMode='boxes' */
      @Prop({
        type: Number,
        required: function (this: StockIssue) { return this.entryMode === 'boxes'; },
        min: 0,
      })
      numberOfBoxes?: number;

      @Prop({
        type: Number,
        required: function (this: StockIssue) { return this.entryMode === 'boxes'; },
        min: 0,
      })
      unitsPerBox?: number;

  @Prop({ type: [CorrectionEntrySchema], default: [] })
  corrections: CorrectionEntry[];


  @Prop({ type: String, enum: ['pending', 'approved', 'rejected', 'partial_rejection', 'corrected'], default: 'pending' })
  status: 'pending' | 'approved' | 'rejected' | 'partial_rejection' | 'corrected';


  @Prop({ type: String, enum: ['correction', 'adjustment', 'rejection', 'damage', 'missing', 'partial_rejection'], default: 'correction' })
  type: string;

  @Prop({ type: [{ 
    quantity: Number, 
    date: Date, 
    status: String, 
    remarks: String 
  }], default: [] })
  received: Array<{ quantity: number; date: Date; status: string; remarks: string }>;

  @Prop({ type: [{ 
    quantity: Number, 
    date: Date, 
    status: String, 
    remarks: String 
  }], default: [] })
  rejected: Array<{ quantity: number; date: Date; status: string; remarks: string }>;

  @Prop({ type: Number, default: 0 })
  available: number;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  actionBy?: Types.ObjectId;

  @Prop()
  actionAt?: Date;

}

export type StockIssueDocument = StockIssue & Document;
export const StockIssueSchema = SchemaFactory.createForClass(StockIssue);
StockIssueSchema.index({ labId: 1, status: 1 });
StockIssueSchema.index({ batchId: 1 });
StockIssueSchema.index({ itemId: 1 });


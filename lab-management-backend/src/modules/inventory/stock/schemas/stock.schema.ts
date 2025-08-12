import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type InventoryStockDocument = InventoryStock & Document;

@Schema({ timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true }, })
export class InventoryStock {
  /** Multi-tenant isolation */
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true, index: true })
  labId: Types.ObjectId;

  /** Reference to inventory item */
  @Prop({ type: Types.ObjectId, ref: 'InventoryItem', required: true, index: true })
  itemId: Types.ObjectId;

  /** Unique batch number per item */
  @Prop({ required: true, trim: true })
  batchNumber: string;

  /** Available quantity (>= 0) */
  @Prop({ type: Number, default: 0, min: 0 })
  quantity: number;

  /** Measurement unit, e.g. 'mg', 'ml', 'pcs' */
  @Prop({ required: true, trim: true })
  unit: string;

  /** Size description, optional */
  @Prop({ type: Number })
  size?: number;

  /** Expiry date; TTL cleanup enabled below */
  @Prop({ type: Date, required: true })
  expiryDate: Date;

  /** Date received into stock */
  @Prop({ type: Date, required: true })
  receivedDate: Date;

  /** Supplier details, optional */
  @Prop({ trim: true })
  supplierName?: string;

  @Prop({ type: String, enum: ['total','boxes','kits','bottles'], default: 'total' })
  entryMode: 'total' | 'boxes' | 'kits' | 'bottles';


  /** Volume per bottle - rename from volumePerContainer or add new */
  @Prop({
      type: Number,
      // only required when entryMode is 'bottles'
      required: function (this: InventoryStock) { return this.entryMode === 'bottles'; },
      min: 0,
    })
    volumePerBottle?: number;

    @Prop({
      type: Number,
      required: function (this: InventoryStock) { return this.entryMode === 'bottles'; },
      min: 0,
    })
    numberOfBottles?: number;

    /** Fields for entryMode='kits' */
    @Prop({
      type: Number,
      required: function (this: InventoryStock) { return this.entryMode === 'kits'; },
      min: 0,
    })
    numberOfKits?: number;

    @Prop({
      type: Number,
      required: function (this: InventoryStock) { return this.entryMode === 'kits'; },
      min: 0,
    })
    testsPerKit?: number;

    /** Fields for entryMode='boxes' */
    @Prop({
      type: Number,
      required: function (this: InventoryStock) { return this.entryMode === 'boxes'; },
      min: 0,
    })
    numberOfBoxes?: number;

    @Prop({
      type: Number,
      required: function (this: InventoryStock) { return this.entryMode === 'boxes'; },
      min: 0,
    })
    unitsPerBox?: number;


  /** Soft-delete flag */
  @Prop({ default: false, index: true })
  deleted?: boolean;

  /** Timestamp when deleted */
  @Prop()
  deletedAt?: Date;
}

export const InventoryStockSchema = SchemaFactory.createForClass(InventoryStock);

// Composite index for quick lookups (allow same batch across labs)
InventoryStockSchema.index(  { labId: 1, itemId: 1, batchNumber: 1 });
// Speed up soft-delete queries per lab
InventoryStockSchema.index({ labId: 1, deleted: 1 });

InventoryStockSchema.index({ labId: 1, itemId: 1, receivedDate: -1, _id: -1 });
InventoryStockSchema.index({ labId: 1, itemId: 1, size: 1, receivedDate: -1, _id: -1 });

InventoryStockSchema.virtual('isExpired').get(function(this: any)
    {return this.expiryDate < new Date();
});



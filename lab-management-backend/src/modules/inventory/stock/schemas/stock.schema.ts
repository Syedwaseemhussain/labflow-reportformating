import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type InventoryStockDocument = InventoryStock & Document;

@Schema({ timestamps: true })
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
  @Prop({ default: 0, min: 0 })
  quantity: number;

  /** Measurement unit, e.g. 'mg', 'ml', 'pcs' */
  @Prop({ required: true, trim: true })
  unit: string;

  /** Size description, optional */
  @Prop({ trim: true })
  size?: string;

  /** Expiry date; TTL cleanup enabled below */
  @Prop({ type: Date, required: true })
  expiryDate: Date;

  /** Date received into stock */
  @Prop({ type: Date, required: true })
  receivedDate: Date;

  /** Supplier details, optional */
  @Prop({ trim: true })
  supplierName?: string;

  /** Volume per container (>= 0) */
  @Prop({ default: 0, min: 0 })
  volumePerContainer?: number;

  /** Entry mode: total count or boxes */
  @Prop({ type: String, enum: ['total', 'boxes'], default: 'total' })
  entryMode: 'total' | 'boxes';

  /** Number of boxes if entryMode='boxes' (>= 0) */
  @Prop({ default: 0, min: 0 })
  numberOfBoxes?: number;

  /** Units per box if applicable (>= 0) */
  @Prop({ default: 0, min: 0 })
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
InventoryStockSchema.index(
  { labId: 1, itemId: 1, batchNumber: 1 }
);
// Optional: mark expired instead of auto-removal
// TTL index removed to preserve expired records for audit/history

/**
 * Virtual to check if stock is expired based on current date
 */
InventoryStockSchema.virtual('isExpired').get(function(this: any) {
  return this.expiryDate < new Date();
});
// Speed up soft-delete queries per lab
InventoryStockSchema.index({ labId: 1, deleted: 1 });

export const StockSchema = SchemaFactory.createForClass(InventoryStock);

// add ye indexes:
StockSchema.index({ labId: 1, itemId: 1, receivedDate: -1, _id: -1 });
StockSchema.index({ labId: 1, itemId: 1, size: 1, receivedDate: -1, _id: -1 });

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type InventoryItemDocument = InventoryItem & Document;

@Schema({ timestamps: true })
export class InventoryItem {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true })
  itemId: string; // Unique per lab

  @Prop({ required: true, trim: true })
  type: string;

  @Prop({ required: true, trim: true })
  category: string;

  @Prop({ trim: true })
  color?: string;

  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true, index: true })
  labId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'labflow_InventoryItems', index: true })
  builtinItemId?: Types.ObjectId;


  @Prop({ default: 0, min: 0 })
  quantity: number;

  @Prop({ default: 5, min: 1 })
  lowStockThreshold: number;

  @Prop({
    type: String,
    enum: ['pieces', 'boxes', 'packs', 'bottles', 'vials', 'units'], // <- ADD as needed!
    default: 'pieces'
  })
  defaultEntryMode: 'pieces' | 'boxes' | 'packs' | 'bottles' | 'vials' | 'units';


  @Prop({ required: true, trim: true, default: "piece" })
  unit: string;


  @Prop({ default: false, index: true })
  deleted?: boolean;
}

export const InventoryItemSchema = SchemaFactory.createForClass(InventoryItem);

// Compound index to enforce unique itemId per lab and speed up lookups
InventoryItemSchema.index({ labId: 1, itemId: 1 }, { unique: true });
// Composite index for querying non-deleted items per lab
InventoryItemSchema.index({ labId: 1, deleted: 1 });
InventoryItemSchema.index(
  { labId: 1, name: 1, type: 1, category: 1 },
  { unique: true }
);

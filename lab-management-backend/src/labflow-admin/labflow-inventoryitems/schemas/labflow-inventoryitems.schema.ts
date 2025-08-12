import { Schema, Prop, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class labflow_InventoryItems extends Document {

  @Prop({ required: true, trim: true, index: true })
  name: string;

  @Prop({ required: true, index: true })
  type: string; // 'Reagent' or 'Kit'

  @Prop({ required: true })
  category: string;

  @Prop({ required: true })
  unit: string;

  @Prop({ required: true })
  purchasedAs: string;

  @Prop() color?: string;

  @Prop({ type: Types.ObjectId, ref: 'Lab', default: null, index: true })
  labId?: Types.ObjectId | null;

  @Prop({ default: true })
  isBuiltin?: boolean;
}

export const LabflowInventoryItemsSchema = SchemaFactory.createForClass(labflow_InventoryItems);

// Each lab can have only one item with a given name
LabflowInventoryItemsSchema.index({ name: 1, labId: 1 }, { unique: true });

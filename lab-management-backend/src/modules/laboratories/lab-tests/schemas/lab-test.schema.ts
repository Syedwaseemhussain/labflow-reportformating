import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LabTestDocument = LabTest & Document;

@Schema({ timestamps: true })
export class LabTest {
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
  labId: Types.ObjectId;

  @Prop({ required: true })
  testName: string;

  @Prop({ type: [String], default: [] })
  shortNames: string[];

  @Prop({ required: true })
  testType: string;

  @Prop({ required: true })
  testCategory: string;

  @Prop()
  price: number;

  @Prop()
  timeRequired: string;

  @Prop({
    type: [
      {
        name: { type: String, required: true },
        unit: { type: String },
        normalRange: { type: String },
        valueType: { type: String, enum: ['number', 'text'], default: 'number' },
      }
    ],
    default: [],
  })
  parameters: Array<{
    name: string;
    unit: string;
    normalRange: string;
    valueType: 'number' | 'text';
  }>;

  @Prop({
    type: [
      {
        itemId: { type: String, required: true },
        quantity: { type: Number, required: true },
        quantityPerTest: { type: Number }, // for reagents
      }
    ],
    default: [],
  })
  requiredInventory: Array<{
    itemId: string;
    quantity: number;
    quantityPerTest?: number;
  }>;

  @Prop({ type: Types.ObjectId, ref: 'GlobalTest' })
  globalTestId?: Types.ObjectId;

  @Prop({ type: [String], default: [] })
  aliases: string[];

  @Prop({ default: true })
  isActive: boolean;
}

export const LabTestSchema = SchemaFactory.createForClass(LabTest);
LabTestSchema.index({ labId: 1, testName: 1 }, { unique: true });

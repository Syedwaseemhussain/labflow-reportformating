// src/lab-tests/schemas/lab-test.schema.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LabTestDocument = LabTest & Document;

@Schema({ timestamps: true })
export class LabTest {
  @Prop({ required: true })
  labId: string; // ✅ Lab ke JWT se ayega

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

  @Prop({ type: Array, default: [] })
  parameters: Array<{
    name: string;
    unit: string;
    normalRange: string;
  }>;

  @Prop({ type: Types.ObjectId, ref: 'GlobalTest' })
  globalTestId?: string;

  @Prop({ type: [String], default: [] }) // ✅ add this
    aliases: string[];


  @Prop({ default: true })
  isActive: boolean;


}

export const LabTestSchema = SchemaFactory.createForClass(LabTest);
LabTestSchema.index({ labId: 1, testName: 1 }, { unique: true });


// src/modules/global-tests/schemas/global-test.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type GlobalTestDocument = GlobalTest & Document;

@Schema({ timestamps: true, collection: 'global_tests' })
export class GlobalTest {

  @Prop({ required: true, index: true, })
  testName: string;

  @Prop({ required: true, index: true, })
  testType: string; // Example: Pathology, Radiology, etc.

  @Prop({ required: true, index: true, })
  testCategory: string; // Example: Hematology, Microbiology, etc.

  @Prop({ type: [{
    name: { type: String, required: true },
    unit: { type: String },
    normalRange: { type: String }
  }], default: [] })
  parameters: Array<{
    name: string;
    unit: string;
    normalRange: string;
  }>;

  @Prop({ type: [String], default: [] }) // ✅ Add this
    shortNames: string[];

  @Prop({ type: [String], default: [] })
  aliases: string[];

}

export const GlobalTestSchema = SchemaFactory.createForClass(GlobalTest);
GlobalTestSchema.index({ testType: 1, testCategory: 1, isActive: 1 });
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type TestDocument = Test & Document;

@Schema({ timestamps: true })
export class Test {



  @Prop({ required: true })
  labId: string; // ✅ each test tied to a specific lab

  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  canonicalName: string;

  @Prop()
  category: string;

  @Prop()
  department: string;

  @Prop()
  timeRequired?: string;

  @Prop()
  instructions?: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ type: Number, required: true })
  price: number;

  @Prop({ type: Array, default: [] })
  ranges: any[];
}

export const TestSchema = SchemaFactory.createForClass(Test);
TestSchema.index({ labId: 1, canonicalName: 1 }, { unique: true });

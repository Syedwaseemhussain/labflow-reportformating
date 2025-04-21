import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type LabDocument = Lab & Document;

@Schema({ timestamps: true })
export class Lab {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  uniqueId: string; // e.g., LAB123XYZ

  @Prop({ required: false })
  logoUrl?: string;

  @Prop({ required: true, unique: true }) // ✅ Add this
  shortCode: string; // e.g., STL, GDC, etc.
}

export const LabSchema = SchemaFactory.createForClass(Lab);

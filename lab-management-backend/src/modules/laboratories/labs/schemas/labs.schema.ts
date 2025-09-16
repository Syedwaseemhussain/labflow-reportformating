import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type LabDocument = Lab & Document;

@Schema({ timestamps: true })
export class Lab {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  uniqueId: string;

  @Prop({ required: true, unique: true })
  shortCode: string;     

  @Prop()
  clinicRegNumber?: string;      

  @Prop({ default: false })
  showClinicRegOnReport: boolean;

  @Prop({ type: String, default: "" })
  legalDisclaimer?: string;

  @Prop({ type: Boolean, default: false })
  showLegalDisclaimer?: boolean;

  @Prop()
  logoUrl?: string;

  @Prop()
  tagline?: string;

  @Prop()
  address?: string;

  @Prop()
  city?: string;

  @Prop()
  email?: string;

  @Prop()
  contact?: string;

  @Prop()
  footerNote?: string;

  @Prop({ type: [String], enum: ['Pathology', 'Radiology'] })
  departments: string[];
}

export const LabSchema = SchemaFactory.createForClass(Lab);

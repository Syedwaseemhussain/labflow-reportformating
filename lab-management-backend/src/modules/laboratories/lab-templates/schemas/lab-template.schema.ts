import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LabTemplateDocument = LabTemplate & Document;

@Schema({ timestamps: true })
export class LabTemplate {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true })
  modality: string;

  @Prop({ type: String, required: true })
  contentHtml: string;

  @Prop([String])
  suggestedTestNames: string[];

  @Prop({ default: 'DRAFT' })
  status: 'ACTIVE' | 'DRAFT' | 'INACTIVE';

  @Prop({ required: true, type: Types.ObjectId })
  labId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'RadiologyTemplate' })
  originalGlobalId: Types.ObjectId;

  @Prop({ default: false })
  isImported: boolean;
}
export const LabTemplateSchema = SchemaFactory.createForClass(LabTemplate);

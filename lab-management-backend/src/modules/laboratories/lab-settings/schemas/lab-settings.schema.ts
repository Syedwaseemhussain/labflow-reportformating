// src/settings/schemas/lab-settings.schema.ts

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type LabSettingsDocument = LabSettings & Document;

@Schema({ timestamps: true })
export class LabSettings {
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
  labId: Types.ObjectId;

  @Prop({ default: 'PKR' })
  currency: string;

  @Prop({ default: 'DD/MM/YYYY' })
  dateFormat: string;

  @Prop({ default: '12hr' })
  timeFormat: string;

  @Prop({ default: 'en' })
  language: string;

  @Prop({ default: 'Thank you for choosing our lab' })
  invoiceFooter: string;

  @Prop({ default: 0 })
  roundingPrecision: number;

  @Prop({ default: 1 })
  reportDecimalPlaces: number;

  @Prop({ default: 'Asia/Karachi' })
  timezone: string;

  @Prop({ default: 'system' })
  themePreference: 'light' | 'dark' | 'system';

  @Prop({ type: [String], default: [] })
  operationalCategories: string[];

  @Prop({ default: false })
  settingsCompleted: boolean;

  @Prop({ default: false })
  inventoryEnabled: boolean;  // ✅ Inventory Toggle

  @Prop({
    type: String,
    enum: ['disabled', 'basic', 'advanced'],
    default: 'disabled'
  })
  sampleCollectionMode: 'disabled' | 'basic' | 'advanced';

  @Prop({ default: false })
  requireReportApproval: boolean;

  @Prop({ default: false })
  allowEditingAfterApproval: boolean;
}

export const LabSettingsSchema = SchemaFactory.createForClass(LabSettings);
LabSettingsSchema.index(
  { labId: 1 },
  { unique: true, name: 'uniq_lab_settings' }
);
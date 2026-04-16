import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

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

  @Prop({ type: Boolean, default: true })
  showUnverifiedWatermark: boolean;

  @Prop()
  logoUrl?: string;

  @Prop()
  affiliationLogoUrl?: string;

  @Prop({ type: Boolean, default: false })
  showAffiliatedLogo?: boolean;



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

  @Prop({ type: Object })
  letterheadConfig?: Record<string, any>;

  // ✅ Urdu Support Fields Add Karen
  @Prop({ type: String, default: "" })
  nameUrdu?: string;

  @Prop({ type: String, default: "" })
  addressUrdu?: string;

  @Prop({ type: Boolean, default: false })
  enableUrduSupport?: boolean;

  @Prop({ type: Boolean, default: false })
  showUrduName?: boolean;

  @Prop({ type: Boolean, default: false })
  showUrduAddress?: boolean;

  @Prop({ type: Boolean, default: true })
  showEnglishName?: boolean;

  @Prop({ type: Boolean, default: true })
  showEnglishAddress?: boolean;

  @Prop({ type: String, default: "#1e295b" })
  themeColor?: string;

  @Prop({ type: String, default: "#0f766e" })
  accentColor?: string;


  @Prop({ type: String, default: "labflow" })
  letterheadFormat?: string;

  @Prop({ type: Boolean, default: false })
  lablogoWatermark?: boolean;

  @Prop({ type: String, default: "" })
  watermarkUrl?: string;

  @Prop({ type: Boolean, default: false })
  useWelfareFormat: boolean;

  @Prop({ type: String, default: 'a project of' })
  projectText: string;

  @Prop({ type: String, nullable: true })
  ngoName: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  owner: Types.ObjectId;

  @Prop({ default: 0 })
  patientsCount: number;

  @Prop({ default: Date.now })
  joinDate: Date;

  // --- Lab Operational Status (separate from billing status) ---
  @Prop({
    type: String,
    enum: ['Active', 'Suspended', 'Inactive', 'SubscriptionExpired'],
    default: 'Active',
  })
  status: string;

  @Prop({
    type: [{
      status: { type: String, required: true },
      reason: { type: String, required: true },
      changedBy: { type: Types.ObjectId },
      changedByName: { type: String },
      changedAt: { type: Date, default: Date.now },
    }],
    default: [],
  })
  statusHistory: Array<{
    status: string;
    reason: string;
    changedBy: Types.ObjectId;
    changedByName: string;
    changedAt: Date;
  }>;
}

export const LabSchema = SchemaFactory.createForClass(Lab);
LabSchema.index({ name: 1 });
LabSchema.index({ email: 1 });
LabSchema.index({ contact: 1 });
LabSchema.index({ status: 1 });
LabSchema.index({ plan: 1 });
LabSchema.index({ createdAt: -1 });
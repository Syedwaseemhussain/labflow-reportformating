import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PatientDocument = Patient & Document;

@Schema({ timestamps: true })
export class Patient {
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
    labId: Types.ObjectId;

  @Prop({ required: true, unique: true })
  patientId: string; // e.g., AL-1234

  @Prop({ required: true })
  fullName: string;

  // Normalized version of fullName (lowercase, trimmed, no extra spaces)
  @Prop()
  normalizedFullName: string;

  // For adult patients only
  @Prop({ type: String, unique: true, sparse: true })
  cnic?: string;

  // For child patients only
  @Prop()
  parentCnic?: string;

  @Prop({ required: true })
  dateOfBirth: Date;

  @Prop({ required: true })
  gender: string;

  @Prop({ required: true })
  contactNumber: string;

  @Prop()
  email?: string;

  @Prop()
  referredBy?: string;

  @Prop({ default: false })
  isChild?: boolean;



}

export const PatientSchema = SchemaFactory.createForClass(Patient);

// ✅ Unique CNIC per lab (only applies if CNIC exists)
PatientSchema.index({ labId: 1, cnic: 1 }, { unique: true, sparse: true });

// ✅ Prevent same-name child under same parent
// Children (if using parentCnic + dob + gender)
PatientSchema.index(
  { labId: 1, parentCnic: 1, dateOfBirth: 1, gender: 1 },
  { unique: true, sparse: true }
);



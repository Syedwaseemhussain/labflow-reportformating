// src/modules/patient/patient.schema.ts
import { Optional } from '@nestjs/common';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PatientDocument = Patient & Document;

export type DobPrecision = 'date' | 'year';
export type IdType = 'none' | 'cnic' | 'bform' | 'passport' | 'nicop';

// helpers
const CNIC_REGEX = /^\d{5}-\d{7}-\d{1}$/;
const trimU = (v?: string) => (typeof v === 'string' ? v.trim() || undefined : v);

@Schema({
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
  strict: 'throw',
  minimize: true,
  versionKey: false,
})
export class Patient {
  // ------------ Multi-tenant ------------
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true, index: true })
  labId: Types.ObjectId;

  // Unique patient code (e.g. AL-1234)
  @Prop({ required: true, unique: true, trim: true })
  patientId: string;

  // Hospital generated Mr no
  @Prop({ type: String })
  mrNo?: string;

  @Prop({ type: String, enum: ['normal', 'subsidized', 'charity'], default: 'normal' })
  patientType: string;

  @Prop({ type: Number, default: 0, min: 0, max: 100 })
  defaultDiscount: number;

  // ------------ Name & Demographics ------------
  @Prop({ required: true, set: trimU })
  fullName: string;

  // populated in pre-validate from fullName
  @Prop()
  normalizedFullName?: string;

  @Prop({ required: true, set: trimU })
  gender: string;

  @Prop({ required: false, set: trimU })
  contactNumber: string;

  @Prop({ set: trimU })
  email?: string;

  // ------------ DOB / Age Model ------------
  @Prop({ enum: ['date', 'year'], default: 'date' })
  dobPrecision: DobPrecision;

  @Prop()
  dateOfBirth?: Date; // used when dobPrecision='date'

  @Prop()
  birthYear?: number; // used when dobPrecision='year'

  // ------------ Flexible ID Model ------------
  @Prop({ enum: ['none', 'cnic', 'bform', 'passport', 'nicop'], default: 'none' })
  idType: IdType;

  // Adult official IDs (cnic/passport/nicop). NOTE: For bform we use bFormNumber instead.
  @Prop({ set: trimU })
  idNumber?: string;

  // ------------ Child / Guardian Info (B-Form flow) ------------
  @Prop({ set: trimU })
  bFormNumber?: string;

  @Prop({ set: trimU })
  parentCnic?: string;

  @Prop({ set: trimU })
  guardianName?: string;

  // ------------ Legacy (optional) ------------
  @Prop({ set: trimU })
  cnic?: string;

  // ------------ Virtuals ------------
  get age(): number | null {
    if (this.dobPrecision === 'date' && this.dateOfBirth) {
      const t = new Date();
      let y = t.getFullYear() - this.dateOfBirth.getFullYear();
      const m = t.getMonth() - this.dateOfBirth.getMonth();
      if (m < 0 || (m === 0 && t.getDate() < this.dateOfBirth.getDate())) y--;
      return y;
    }
    if (this.dobPrecision === 'year' && this.birthYear) {
      return new Date().getFullYear() - this.birthYear;
    }
    return null;
  }
}

export const PatientSchema = SchemaFactory.createForClass(Patient);

// ------------ Indexes ------------
PatientSchema.index({ labId: 1, contactNumber: 1 });
PatientSchema.index({ labId: 1, normalizedFullName: 1, birthYear: 1 });

// Same name + exact DOB + mobile (for dobPrecision='date')
PatientSchema.index(
  { labId: 1, normalizedFullName: 1, dateOfBirth: 1, contactNumber: 1 },
  { unique: true, partialFilterExpression: { dobPrecision: 'date' } }
);

// Same name + birthYear + mobile (for dobPrecision='year')
PatientSchema.index(
  { labId: 1, normalizedFullName: 1, birthYear: 1, contactNumber: 1 },
  { unique: true, partialFilterExpression: { dobPrecision: 'year' } }
);


// Unique per lab for adult official IDs (cnic/passport/nicop). Sparse so only applies when idNumber exists.
PatientSchema.index({ labId: 1, idType: 1, idNumber: 1 }, { unique: true, sparse: true });

// Legacy CNIC uniqueness (only keep if you still store legacy cnic)
PatientSchema.index({ labId: 1, cnic: 1 }, { unique: true, sparse: true });

// Child search/de-dup signal (parentCnic + name + year). Keep non-unique unless your business needs strict de-dup.
PatientSchema.index(
  { labId: 1, parentCnic: 1, fullName: 1, birthYear: 1 },
  { unique: false, sparse: true }
);
PatientSchema.index({ labId: 1, createdAt: -1 });
PatientSchema.index({ labId: 1, fullName: 1 });
PatientSchema.index({ labId: 1, patientId: 1 });

// ------------ Virtual for display ID (optional) ------------
PatientSchema.virtual('displayId').get(function (this: any) {
  if (this.idType === 'bform' && this.bFormNumber) return `BFORM: ${this.bFormNumber}`;
  return this.idType && this.idType !== 'none' && this.idNumber
    ? `${String(this.idType).toUpperCase()}: ${this.idNumber}`
    : 'No ID';
});

// ------------ Validation / Cleanup ------------
PatientSchema.pre('validate', function (next) {
  const doc = this as PatientDocument;
  const now = new Date();
  const currentYear = now.getFullYear();

  // keep normalized name synced
  if (doc.fullName) {
    doc.normalizedFullName = String(doc.fullName).trim().toLowerCase().replace(/\s+/g, ' ');
  }

  // DOB guards
  if (doc.dobPrecision === 'date') {
    if (!doc.dateOfBirth) return next(new Error('dateOfBirth is required when dobPrecision="date"'));
    if (doc.dateOfBirth > now) return next(new Error('dateOfBirth cannot be in the future'));
    if (!doc.birthYear) doc.birthYear = doc.dateOfBirth.getFullYear();
  } else if (doc.dobPrecision === 'year') {
    if (!doc.birthYear) return next(new Error('birthYear is required when dobPrecision="year"'));
    if (doc.birthYear < 1900 || doc.birthYear > currentYear) {
      return next(new Error('birthYear out of range'));
    }
    doc.dateOfBirth = undefined as any;
  } else {
    doc.dobPrecision = 'date';
  }

  // Adult vs Child cleanup
  if (doc.idType === 'bform') {
    // child flow: clear adult idNumber
    doc.idNumber = undefined;

    // At least one of bFormNumber/parentCnic/guardianName required
    const hasAny = !!doc.bFormNumber || !!doc.parentCnic || !!doc.guardianName;
    if (!hasAny) {
      return next(new Error('For B-Form, provide bFormNumber or parentCnic or guardianName'));
    }

    // optional: validate parent CNIC format if present
    if (doc.parentCnic && !CNIC_REGEX.test(doc.parentCnic)) {
      return next(new Error('parentCnic must be in format 12345-1234567-1'));
    }
  } else {
    // adult/none: drop child-only fields
    doc.bFormNumber = undefined;
    doc.parentCnic = undefined;
    doc.guardianName = undefined;

    // adult IDs: if selected, idNumber required
    if (doc.idType && doc.idType !== 'none') {
      if (!doc.idNumber) return next(new Error(`idNumber is required for idType="${doc.idType}"`));
      if (doc.idType === 'cnic' && doc.idNumber && !CNIC_REGEX.test(doc.idNumber)) {
        return next(new Error('CNIC must be in format 12345-1234567-1'));
      }
    } else {
      // none → ensure idNumber not persisted
      doc.idNumber = undefined;
    }
  }

  next();
});
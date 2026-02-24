import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type InvoiceDocument = Invoice & Document;

@Schema({ timestamps: true })
export class Invoice {
  @Prop({ required: true, unique: true })
  invoiceNumber: string;

  @Prop({ required: true })
  referenceId: string;

  @Prop({ type: Types.ObjectId, ref: 'Patient', required: true })
  patientId: Types.ObjectId;

  // 🔴 MODE: Either individual tests OR a package
  @Prop({
    type: String,
    enum: ['tests', 'package'],
    required: true,
    default: 'tests'
  })
  invoiceMode: 'tests' | 'package';

  // ---------- PACKAGE INVOICE ----------
  @Prop({ type: Types.ObjectId, ref: 'HealthPackage' })
  packageId?: Types.ObjectId;

  @Prop({ type: String })
  packageName?: string;

  @Prop()
  packagePrice?: number;

  // ---------- INDIVIDUAL TESTS ----------
  @Prop({ type: [Types.ObjectId], ref: 'PatientTest', default: [] })
  testIds: Types.ObjectId[];

  @Prop({ type: Date, required: true })
  visitDate: Date;

  @Prop({ type: Number, default: 0, required: true })
  subtotal: number; // Before discount, sum of all tests

  @Prop({
    type: String,
    enum: ['percentage', 'fixed'],
    default: 'percentage'
  })
  discountType: 'percentage' | 'fixed';

  @Prop({ type: Number, default: 0 }) // percentage value
  discount: number;

  @Prop({ type: Number, default: 0 }) // fixed Rs amount
  fixedDiscount: number;

  @Prop({ type: Number, default: 0 }) // calculated discount
  discountAmount: number;

  @Prop({ required: true })
  totalAmount: number;

  @Prop({ type: Number, default: 0 })
  paidAmount: number;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  createdBy: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
  labId: Types.ObjectId;

  @Prop({ type: String, enum: ['Unpaid', 'Partially Paid', 'Paid'], default: 'Unpaid' })
  paymentStatus: string;

  @Prop({ type: String })
  paymentMethod?: string;

  @Prop({ type: String })
  bankName?: string;

  @Prop()
  accessPin?: string;

}

export const InvoiceSchema = SchemaFactory.createForClass(Invoice);

// 1️⃣ DASHBOARD / DAILY VIEW (MOST IMPORTANT)
InvoiceSchema.index(
  { labId: 1, paymentStatus: 1, createdAt: -1 },
  { name: 'idx_lab_payment_created' }
);

// 2️⃣ DATE-BASED REPORTS (FINANCIAL REPORTS)
InvoiceSchema.index(
  { labId: 1, visitDate: -1 },
  { name: 'idx_lab_visitDate' }
);

// 3️⃣ PATIENT INVOICE HISTORY (PATIENT PORTAL)
InvoiceSchema.index(
  { labId: 1, patientId: 1, visitDate: -1 },
  { name: 'idx_lab_patient_history' }
);

// 4️⃣ QUICK SEARCH / REFERENCE
InvoiceSchema.index(
  { labId: 1, invoiceNumber: 1 },
  { name: 'idx_lab_invoice_search' }
);

// 5️⃣ PAYMENT COLLECTION VIEW
InvoiceSchema.index(
  { labId: 1, paymentStatus: 1, visitDate: -1 },
  { name: 'idx_lab_payment_due' }
);

// 6️⃣ TEST-BASED LOOKUPS (For Test Management Reference IDs)
InvoiceSchema.index(
  { testIds: 1 },
  { name: 'idx_invoice_testIds' }
);
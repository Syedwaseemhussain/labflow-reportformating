// src/modules/doctor-commissions/schemas/doctor-commission.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type DoctorCommissionDocument = DoctorCommission & Document;

@Schema({
  timestamps: true,
  collection: 'doctorcommissions'
})
export class DoctorCommission {
  // ============ REFERENCES ============
  @Prop({ type: Types.ObjectId, ref: 'Doctor', required: true, index: true })
  doctorId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true, index: true })
  labId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Patient', required: true })
  patientId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PatientTest', required: true })
  testId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Invoice' })
  invoiceId?: Types.ObjectId;

  // ============ DENORMALIZED DATA (for speed) ============
  @Prop({ required: true })
  patientName: string;

  @Prop({ required: true })
  testName: string;

  @Prop({ required: true })
  price: number;

  // ============ COMMISSION DETAILS ============
  @Prop({ required: true })
  commissionAmount: number;

  @Prop({ required: true })
  commissionPercentage: number;

  @Prop({ required: true })
  date: Date;

  // ============ FOR FILTERING/GROUPING ============
  @Prop()
  year: number;

  @Prop()
  month: number;

  @Prop()
  yearMonth: string; // Format: "2025-05"
}

export const DoctorCommissionSchema = SchemaFactory.createForClass(DoctorCommission);

// ============ INDEXES FOR PERFORMANCE ============
// For doctor panel queries
DoctorCommissionSchema.index({ doctorId: 1, date: -1 });
DoctorCommissionSchema.index({ doctorId: 1, yearMonth: -1 });

// For lab-wise queries
DoctorCommissionSchema.index({ labId: 1, date: -1 });
DoctorCommissionSchema.index({ labId: 1, doctorId: 1 });

// For monthly reports
DoctorCommissionSchema.index({ labId: 1, yearMonth: 1, doctorId: 1 });

DoctorCommissionSchema.index(
  { labId: 1, doctorId: 1, testId: 1 },
  { unique: true, name: 'uniq_lab_doctor_test_commission' }
);

DoctorCommissionSchema.index(
  { doctorId: 1, labId: 1, testId: 1, status: 1 },
  { name: 'idx_commission_removal' }
);
// status: 'earned' filter with existing indexes miss ho raha hai
DoctorCommissionSchema.index(
  { labId: 1, doctorId: 1, status: 1, yearMonth: 1 },
  { name: 'idx_lab_doctor_status_month' }
);
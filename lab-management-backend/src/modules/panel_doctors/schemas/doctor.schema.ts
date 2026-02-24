import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types , Schema as MongooseSchema } from 'mongoose';
import { Patient } from '@modules/patients/schemas/patient.schema';
import { PatientTest } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';

export type DoctorDocument = Doctor & Document;

@Schema({ timestamps: true })
export class Doctor {
  @Prop({ required: true })
  doctorName: string;

  @Prop()
  specialization: string;

  @Prop()
  hospital: string;

  @Prop({ required: true })
  mobile_number: string; // ✅ Corrected

  @Prop({ default: 0 })
    commission: number; // ✅ default commission is 0

  @Prop({ default: 0 })
    totalReferrals: number; // ✅ initialize referrals count

  @Prop({ default: 0 })
    totalCommissionEarned: number; // ✅ initialize commission earned

  @Prop({ default: 0 })
    totalCommissionPaid: number; // ✅ initialize commission paid

  @Prop()
  normalizedFullName: string;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Lab', required: true })
    labId: Types.ObjectId;

  @Prop({ required: true })
  labShortCode: string;

  @Prop({ required: true, unique: true })
  doctorId: string; // ✅ Add this properly

   @Prop({
      type: [
        {
          patient: { type: MongooseSchema.Types.ObjectId, ref: 'Patient' },
          test: { type: MongooseSchema.Types.ObjectId, ref: 'Test' },
          visitDate: { type: Date },
          commissionEarned: { type: Number },
        }
      ],
      default: []
    })
    patients: Array<{
      patient: MongooseSchema.Types.ObjectId;
      test: MongooseSchema.Types.ObjectId;
      visitDate: Date;
      commissionEarned: number;
    }>;

    @Prop({
      type: [
        {
          paymentId: { type: String },
          date: { type: Date },
          amount: { type: Number },
          testName: { type: String },         // ✅ Add this
         paymentMethod: { type: String },
          notes: { type: String },
        }
      ],
      default: []
    })
    payments: Array<{
      paymentId: string;
      testName: string;
      date: Date;
      amount: number;
      paymentMethod: string;
      notes?: string;
    }>;

}

export const DoctorSchema = SchemaFactory.createForClass(Doctor);
DoctorSchema.index({labId: 1, "payments.date": 1})
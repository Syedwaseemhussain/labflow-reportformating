import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types, } from 'mongoose';
import mongoose from 'mongoose';
import { Doctor } from '@/modules/panel doctors/schemas/doctor.schema';

@Schema({ timestamps: true, minimize: true, toJSON: { virtuals: true }, toObject: { virtuals: true }, })
export class PatientTest {
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Lab', required: true })
  lab: Types.ObjectId; // Linked to the Lab that owns the patient and test

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true })
  patient: Types.ObjectId; // Reference to Patient

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'LabTest', required: true })
  test: Types.ObjectId; // Reference to the Test (from Test collection)

  @Prop({ required: true })
  testName: string;

  @Prop()
  price: number; // Optional override (can be fetched from Test schema if not provided)

  @Prop({ required: true })
  visitDate: Date;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User' })
  assignedBy: Types.ObjectId; // Reference to Admin or Technician

  @Prop({ default: 'pending' }) // pending | collected
  sampleStatus: string;

  @Prop({ default: 'pending' }) // pending | completed | cancelled
  status: string;

  @Prop({ type: Types.ObjectId, ref: Doctor.name, required: false })
  referredDoctorId?: Types.ObjectId; // ✅ NEW FIELD

  @Prop({ type: String, required: false })
  referredByName?: string;

  @Prop()
  cancelReason?: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: 'User' })
  cancelledBy?: Types.ObjectId;

  @Prop()
  cancelledAt?: Date;

}


// ✅ This is the correct type for use in services/controllers
export type PatientTestDocument = HydratedDocument<PatientTest>;

// ✅ This exports the actual Mongoose schema
export const PatientTestSchema = SchemaFactory.createForClass(PatientTest);

//PatientTestSchema.index({ lab: 1, patient: 1, test: 1, visitDate: 1 }, { unique: true });
// PatientTestSchema.index(
//   { lab: 1, patient: 1, test: 1, visitDate: 1, status: 1 },
//   { unique: true, partialFilterExpression: { status: { $in: ["pending", "in-progress"] } } }
// );
PatientTestSchema.index({ lab: 1, visitDate: 1 });
PatientTestSchema.index({ lab: 1, patient: 1 });
PatientTestSchema.index({ lab: 1, test: 1 });
PatientTestSchema.index({ lab: 1, visitDate: 1, patient: 1 });




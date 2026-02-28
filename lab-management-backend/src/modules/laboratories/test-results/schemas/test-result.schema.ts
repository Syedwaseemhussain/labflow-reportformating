import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { CultureData, CultureDataSchema } from './culture-result.schema';

@Schema({ _id: false }) // <-- prevent _id on each attachment
class Attachment {
  @Prop({ required: true })
  url: string;

  @Prop({ required: true, enum: ['image', 'pdf'] })
  type: 'image' | 'pdf';
}

@Schema({ timestamps: true })
export class TestResult {
  @Prop({ type: Types.ObjectId, ref: 'LabTest', required: true })
  test: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'PatientTest', required: true })
  patientTest: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Patient', required: true })
  patient: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
  lab: Types.ObjectId;

  @Prop({ type: Boolean, default: false})
  noInterpretationRequired: boolean

  @Prop()
  doctorRemarks?: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reportedBy: Types.ObjectId;

  @Prop({ type: String, enum: ["pending", "in-process", "completed", "approved"], default: "pending" })
  status: string;

  /** For radiology: plain text findings/report */
  @Prop()
  findings?: string;

  /** For radiology: attached files (images, PDFs, etc) */
  @Prop({ type: [Attachment], default: [] }) // <-- THIS LINE IS THE FIX!
  attachments?: { url: string; type: 'image' | 'pdf' }[];

  @Prop({ type: Boolean, default: false })
  printedOnly?: boolean;


  @Prop([
    {
      name: { type: String },
      group: { type: String, trim: true },
      value: { type: String },
      unit: { type: String },
      normalRange: { type: String },
      remarks: { type: String },
      valueType: {
        type: String,
        enum: ['number', 'text'],
        default: 'number'
      },
      _id: false
    }
  ])
  parameters: {
    name: string;
    group?: string;
    value: string;
    unit: string;
    normalRange: string;
    remarks?: string;
    valueType?: 'number' | 'text';
  }[];

  @Prop({ type: CultureDataSchema, default: null })
  cultureData?: CultureData;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;


}

export type TestResultDocument = TestResult & Document;
export const TestResultSchema = SchemaFactory.createForClass(TestResult);

// 1️⃣ Dashboard / queues (MOST IMPORTANT)
TestResultSchema.index(
  { lab: 1, status: 1, createdAt: -1 },
  { name: 'idx_lab_status_created' }
);

// 2️⃣ Patient report history
TestResultSchema.index(
  { lab: 1, patient: 1, createdAt: -1 },
  { name: 'idx_lab_patient_history' }
);

// 3️⃣ PatientTest → Result lookup (workflow critical)
TestResultSchema.index(
  { lab: 1, patientTest: 1 },
  { unique: true, name: 'uniq_lab_patientTest_result' }
);

// 4️⃣ Test-based analytics (optional but useful)
TestResultSchema.index(
  { lab: 1, test: 1, createdAt: -1 },
  { name: 'idx_lab_test_created' }
);

// 5 Culture-based 
TestResultSchema.index(
  { lab: 1, "cultureData.organisms.name": 1 },
  { name: "idx_lab_culture_organism", sparse: true }
);

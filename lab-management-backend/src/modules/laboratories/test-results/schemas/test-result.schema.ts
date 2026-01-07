import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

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

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;
}

export type TestResultDocument = TestResult & Document;
export const TestResultSchema = SchemaFactory.createForClass(TestResult);

TestResultSchema.index({ lab: 1, createdAt: -1 });
TestResultSchema.index({ patientTest: 1 });
TestResultSchema.index({ status: 1 });
TestResultSchema.index({ patient: 1, test: 1 });
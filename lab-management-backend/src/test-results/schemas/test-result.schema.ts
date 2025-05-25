import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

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
  doctorRemarks?: string

  @Prop({ type: Types.ObjectId, ref: 'User' })
  reportedBy: Types.ObjectId;


  @Prop({ type: String, enum: ["pending", "in-process", "completed", "approved"], default: "pending" })
  status: string;







  @Prop([
    {
      name: { type: String },
      value: { type: String },
      unit: { type: String },
      normalRange: { type: String },
      remarks: { type: String }
    }
  ])
  parameters: {
    name: string;
    value: string;
    unit: string;
    normalRange: string;
    remarks?: string;
  }[];

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy: Types.ObjectId;
}

export type TestResultDocument = TestResult & Document;
export const TestResultSchema = SchemaFactory.createForClass(TestResult);

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';


export type SampleCollectionDocument = SampleCollection & Document;

@Schema({ timestamps: true })
export class SampleCollection {
  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
  labId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Patient', required: true })
  patient: Types.ObjectId;

  @Prop({ type: [Types.ObjectId], ref: 'PatientTest', required: true })
  testIds: Types.ObjectId[];

  @Prop({ type: [Types.ObjectId], ref: 'PatientTest', required: true })
  patientTestIds: Types.ObjectId[];

  @Prop({ type: Date, required: true })
  collectionDate: Date;

  @Prop({ type: String, required: true })
  collectionTime: string;

  @Prop({ type: String, required: true, enum: ["OPD", "Ward", "ICU", "Home", "Lab", "Other"] })
  collectionSpot: string;

  @Prop({ type: String, required: true })
  sampleType: string;

  @Prop({ type: String, required: true, unique: true })
  sampleNumber: string;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  collectedBy: Types.ObjectId;

  @Prop({ type: String, default: "" })
  notes?: string;

  // Reference to all stock issues (for audit)
  @Prop({ type: [Types.ObjectId], ref: 'StockConsumption', default: [] })
  stockConsumptions: Types.ObjectId[];


}

export const SampleCollectionSchema = SchemaFactory.createForClass(SampleCollection);
SampleCollectionSchema.index({ labId: 1, patient: 1 });
SampleCollectionSchema.index({ testIds: 1 });
SampleCollectionSchema.index({ collectionDate: -1 });
SampleCollectionSchema.index({ labId: 1, sampleNumber: 1 }, { unique: true });



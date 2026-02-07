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

  @Prop({ type: String, required: true })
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

// 0️⃣ LAB-SCOPED UNIQUE SAMPLE NUMBER (CRITICAL FIX)
SampleCollectionSchema.index(
  { labId: 1, sampleNumber: 1 },
  { unique: true, name: 'idx_lab_sample_unique' }
);

// 1️⃣ DAILY COLLECTION QUEUE (MOST USED)
SampleCollectionSchema.index(
  { labId: 1, collectionDate: -1 },
  { name: 'idx_lab_collection_date' }
);

// 2️⃣ PATIENT'S SAMPLE HISTORY
SampleCollectionSchema.index(
  { labId: 1, patient: 1, collectionDate: -1 },
  { name: 'idx_lab_patient_history' }
);

// 3️⃣ COLLECTION SPOT FILTERING
SampleCollectionSchema.index(
  { labId: 1, collectionSpot: 1, collectionDate: -1 },
  { name: 'idx_lab_spot_date' }
);

// 4️⃣ TEST-BASED SEARCH (if searching by specific test)
SampleCollectionSchema.index(
  { labId: 1, patientTestIds: 1 },
  { name: 'idx_lab_patient_test_search' }
);


// 5️⃣ COLLECTOR/STAFF PERFORMANCE
SampleCollectionSchema.index(
  { labId: 1, collectedBy: 1, collectionDate: -1 },
  { name: 'idx_lab_collector_date' }
);



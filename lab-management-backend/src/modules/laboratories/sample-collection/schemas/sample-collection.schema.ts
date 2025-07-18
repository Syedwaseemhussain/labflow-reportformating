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

  @Prop({ type: Types.ObjectId, ref: 'PatientTest', required: true })
  patientTestId: Types.ObjectId;

  @Prop({ type: String, required: true })
  patientName: string;

  @Prop({ type: Date, required: true })
  collectionDate: Date;

  @Prop({ type: String, required: true })
  collectionTime: string;

  @Prop({ type: String, required: true })
  collectedBy: string;

  @Prop({ type: String, required: true })
  sampleType: string;

  @Prop({
    type: [
      {
        inventoryId: { type: Types.ObjectId, ref: 'InventoryItem', required: true },
        name: { type: String, required: true },
        quantityUsed: { type: Number, required: true },
        unit: { type: String, required: true },
      }
    ],
    default: []
  })
  itemsUsed: Array<{
    inventoryId: Types.ObjectId;
    name: string;
    quantityUsed: number;
    unit: string;
  }>;

  @Prop({ type: String, default: "" })
  notes?: string;
}

export const SampleCollectionSchema = SchemaFactory.createForClass(SampleCollection);

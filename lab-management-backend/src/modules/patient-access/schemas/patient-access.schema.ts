import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PatientAccessDocument = PatientAccess & Document;

@Schema({ timestamps: true })
export class PatientAccess {
  @Prop({ type: Types.ObjectId, ref: 'Patient', required: true })
  patientId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
  labId: Types.ObjectId;

  @Prop({ required: true })
  accessPin: string; // 🔐 hashed

  @Prop({ type: Types.ObjectId, ref: 'Invoice', default: null })
  createdByInvoiceId?: Types.ObjectId;

  @Prop({ type: Date, required: true, index: { expires: 0 } }) // TTL index
  expiresAt: Date;

  @Prop({ default: false })
  pinSentToPatient: boolean;

}

export const PatientAccessSchema = SchemaFactory.createForClass(PatientAccess);

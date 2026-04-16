import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PartnerLabAssignmentDocument = PartnerLabAssignment & Document;

@Schema({ collection: 'partner_lab_assignments', timestamps: true })
export class PartnerLabAssignment {
  @Prop({ type: Types.ObjectId, required: true, index: true })
  partnerId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, required: true })
  labId: Types.ObjectId;

  @Prop()
  labName: string;

  @Prop({ type: Number, required: true })
  commissionRate: number;

  @Prop({ type: Date, required: true })
  startDate: Date;

  @Prop({ type: Date, default: null })
  endDate: Date;

  @Prop({ type: String, enum: ['Active', 'Expired'], default: 'Active' })
  status: string;
}

export const PartnerLabAssignmentSchema = SchemaFactory.createForClass(PartnerLabAssignment);
PartnerLabAssignmentSchema.index({ labId: 1 }, { unique: true });
PartnerLabAssignmentSchema.index({ partnerId: 1, status: 1 });

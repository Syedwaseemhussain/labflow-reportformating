import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type ReferralPartnerDocument = ReferralPartner & Document;

@Schema({ collection: 'referral_partners', timestamps: true })
export class ReferralPartner {
  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  email: string;

  @Prop()
  phone: string;

  @Prop()
  company: string;

  @Prop({ type: Number, default: 10 })
  commissionRate: number;

  @Prop()
  notes: string;

  @Prop({ type: String, enum: ['Active', 'Inactive'], default: 'Active' })
  status: string;

  // Denormalized summary — updated by commission calculation, not live
  @Prop({ type: Number, default: 0 })
  totalReferrals: number;

  @Prop({ type: Number, default: 0 })
  successfulReferrals: number;

  @Prop({ type: Number, default: 0 })
  totalCommission: number;

  @Prop({ type: Number, default: 0 })
  pendingCommission: number;

  @Prop({ type: Number, default: 0 })
  paidCommission: number;

  @Prop()
  lastActivityAt: Date;
}

export const ReferralPartnerSchema = SchemaFactory.createForClass(ReferralPartner);
ReferralPartnerSchema.index({ status: 1 });
ReferralPartnerSchema.index({ email: 1 }, { unique: true });

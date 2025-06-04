import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class BankCard extends Document {
  @Prop({ required: true })
  bankName: string;

  @Prop({ required: true })
  discountPercentage: number;

  @Prop({ required: true })
  startDate: Date;

  @Prop({ required: true })
  endDate: Date;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ required: true })
  labId: string;
}

export const BankCardSchema = SchemaFactory.createForClass(BankCard);

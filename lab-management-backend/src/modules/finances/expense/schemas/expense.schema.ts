import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type ExpenseDocument = Expense & Document;

@Schema({ timestamps: true })
export class Expense {
  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true })
  category: string;

  @Prop({ required: true })
  paymentMethod: string;

  @Prop()
  notes?: string;

  @Prop({ required: true })
  date: Date; // stored as yyyy-mm-dd string

  @Prop({ type: Types.ObjectId, ref: 'Lab', required: true })
  labId: Types.ObjectId;

  @Prop()
  expenseNumber: string;

}

export const ExpenseSchema = SchemaFactory.createForClass(Expense);
ExpenseSchema.index({ labId: 1, createdAt: 1, category: 1 });
ExpenseSchema.index({ labId: 1, createdAt: 1 });
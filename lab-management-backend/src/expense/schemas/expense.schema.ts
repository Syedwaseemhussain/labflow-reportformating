import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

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
  date: string; // stored as yyyy-mm-dd string

  @Prop({ required: true })
  labId: string;

  @Prop()
  expenseNumber: string;

}

export const ExpenseSchema = SchemaFactory.createForClass(Expense);

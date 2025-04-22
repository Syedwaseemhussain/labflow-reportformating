import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Expense, ExpenseDocument } from './schemas/expense.schema';
import { Model } from 'mongoose';
import { CreateExpenseDto } from './dto/create-expense.dto';

@Injectable()
export class ExpenseService {
  constructor(
    @InjectModel(Expense.name)
    private expenseModel: Model<ExpenseDocument>,
  ) {}

  async createExpense(dto: CreateExpenseDto & { labShortCode: string }): Promise<Expense> {
    const today = new Date();
    const dayjs = require('dayjs');
    const datePart = dayjs(today).format('YYYYMMDD');

    const count = await this.expenseModel.countDocuments({
      labId: dto.labId,
      date: dto.date, // this should be yyyy-mm-dd string ideally
    });

    const sequence = String(count + 1).padStart(4, '0');
    const expenseNumber = `${dto.labShortCode}-EXP-${datePart}-${sequence}`;

    return await this.expenseModel.create({
      ...dto,
      expenseNumber,
    });
  }

  async getExpensesByLab(labId: string): Promise<Expense[]> {
    return this.expenseModel.find({ labId }).sort({ createdAt: -1 });
  }
}

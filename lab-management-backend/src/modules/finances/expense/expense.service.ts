import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Expense, ExpenseDocument } from './schemas/expense.schema';
import { Model, Types } from 'mongoose';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { LabSettings, LabSettingsDocument } from '@modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { ExpenseCounterSchema } from './schemas/expense-counter.schema';


// Use require() for dayjs in CommonJS environment
const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
const advancedFormat = require('dayjs/plugin/advancedFormat');

// Extend dayjs with plugins
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(advancedFormat);

@Injectable()
export class ExpenseService {
  constructor(
    @InjectModel(Expense.name)
    private expenseModel: Model<ExpenseDocument>,

    @InjectModel('ExpenseCounter')
    private expenseCounterModel: Model<any>,

    @InjectModel(LabSettings.name)
    private readonly labSettingsModel: Model<LabSettingsDocument>,
  ) { }

  async createExpense(
    dto: CreateExpenseDto,
    labId: string,
    labShortCode: string,
  ): Promise<Expense> {
    // Use the same dayjs instance we configured above
    const labObjectId = new Types.ObjectId(labId);
    const datePart = dayjs().format('YYYYMMDD');

    let counter = await this.expenseCounterModel.findOne({
      labId: labObjectId,
      date: datePart,
    });

    if (!counter) {
      // 🔹 Find last expense of same day
      const lastExpense = await this.expenseModel
        .findOne({
          labId: labObjectId,
          expenseNumber: new RegExp(`-${datePart}-`)
        })
        .sort({ createdAt: -1 });

      const lastSeq = lastExpense
        ? Number(lastExpense.expenseNumber.split('-').pop())
        : 0;

      counter = await this.expenseCounterModel.create({
        labId: labObjectId,
        date: datePart,
        seq: lastSeq,
      });
    }

    // Now increment safely
    counter.seq += 1;
    await counter.save();

    const expenseNumber = `${labShortCode}-EXP-${datePart}-${String(counter.seq).padStart(4, '0')}`;


    return this.expenseModel.create({
      ...dto,
      labId: labObjectId,
      date: dayjs(dto.date).toDate(), // Proper date conversion
      expenseNumber,
    });
  }

  async getExpensesByLab(labId: string, startDate?: string, endDate?: string): Promise<Expense[]> {
    const settings = await this.labSettingsModel.findOne({ labId: new Types.ObjectId(labId) });
    if (!settings) throw new NotFoundException('Lab settings not found');

    const match: any = { labId: new Types.ObjectId(labId) };

    // Always use timeZone from settings
    const timeZone = settings.timezone || "Asia/Karachi";

    if (startDate && endDate) {
      // Convert to local timezone, then to UTC for MongoDB
      const start = dayjs.tz(startDate, timeZone).startOf('day').toDate();
      const end = dayjs.tz(endDate, timeZone).add(1, 'day').startOf('day').toDate();

      match.date = { $gte: start, $lt: end }; // ✅ Correct range
    }
    const results = await this.expenseModel.find(match).lean().exec();
    return results;

  }

}
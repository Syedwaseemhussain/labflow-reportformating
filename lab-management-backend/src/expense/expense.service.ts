import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Expense, ExpenseDocument } from './schemas/expense.schema';
import { Model } from 'mongoose';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { LabSettings, LabSettingsDocument } from '@/lab-settings/schemas/lab-settings.schema';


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
    @InjectModel(LabSettings.name)
        private readonly labSettingsModel: Model<LabSettingsDocument>,
  ) {}

  async createExpense(dto: CreateExpenseDto & { labShortCode: string }): Promise<Expense> {
    // Use the same dayjs instance we configured above
    const datePart = dayjs().format('YYYYMMDD');

    const count = await this.expenseModel.countDocuments({
      labId: dto.labId,
      date: {
        $gte: dayjs(dto.date).startOf('day').toDate(),
        $lte: dayjs(dto.date).endOf('day').toDate()
      }
    });

    const sequence = String(count + 1).padStart(4, '0');
    const expenseNumber = `${dto.labShortCode}-EXP-${datePart}-${sequence}`;

    return this.expenseModel.create({
      ...dto,
      date: dayjs(dto.date).toDate(), // Proper date conversion
      expenseNumber,
    });
  }

  async getExpensesByLab(labId: string, startDate?: string, endDate?: string): Promise<Expense[]> {
      const settings = await this.labSettingsModel.findOne({ labId: labId });
      if (!settings) throw new Error('Lab settings not found');
      const match: any = { labId };

      // Always use timeZone from settings
      const timeZone = settings.timezone || "Asia/Karachi";

      if (startDate && endDate) {
        // Convert to local timezone, then to UTC for MongoDB
        const start = dayjs.tz(startDate, timeZone).startOf('day').utc().toDate();
        const end = dayjs.tz(endDate, timeZone).endOf('day').utc().toDate();

        console.log('Adjusted date range filter:', {
          input: { startDate, endDate, timeZone },
          utcRange: { start, end },
          explanation: 'Includes full local days in UTC time'
        });

        match.date = { $gte: start, $lte: end };
      }
  // 👇 NEW DEBUG LINES
  if (match.date) {
    console.log("Type of $gte:", typeof match.date.$gte, match.date.$gte);
    console.log("Type of $lte:", typeof match.date.$lte, match.date.$lte);
  }

      const results = await this.expenseModel.find(match).exec();
      console.log("ALL EXPENSES:", results.length, results);
      return results;

  }

}
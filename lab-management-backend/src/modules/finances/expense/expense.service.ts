import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Expense, ExpenseDocument } from './schemas/expense.schema';
import { Model, Types } from 'mongoose';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';
import { GetExpensesDto } from './dto/get-expenses.dto';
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

  async getExpensesByLabPaginated(labId: string, query: GetExpensesDto) {
    const LIMIT = Math.min(Number(query.limit) || 20, 100);
    const { cursor, startDate, endDate, category, search } = query;

    const labObjectId = new Types.ObjectId(labId);
    const settings = await this.labSettingsModel.findOne({ labId: labObjectId });
    if (!settings) throw new NotFoundException('Lab settings not found');

    const timeZone = settings.timezone || "Asia/Karachi";
    const filter: any = { labId: labObjectId };

    // Cursor pagination
    if (cursor) {
      try {
        const decoded = Buffer.from(cursor, "base64").toString("utf8");
        filter._id = { $lt: new Types.ObjectId(decoded) };
      } catch {
        throw new BadRequestException("Invalid cursor");
      }
    }

    // Date filter
    if (startDate && endDate) {
      const start = dayjs.tz(startDate, timeZone).startOf('day').toDate();
      const end = dayjs.tz(endDate, timeZone).add(1, 'day').startOf('day').toDate();
      filter.date = { $gte: start, $lt: end };
    }

    // Category filter
    if (category && category !== 'all') {
      filter.category = category;
    }

    // Search on title
    if (search && search.trim().length > 1) {
      const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.title = { $regex: new RegExp(safeSearch, "i") };
    }

    const expenses = await this.expenseModel
      .find(filter)
      .sort({ _id: -1 })
      .limit(LIMIT + 1)
      .lean();

    const hasMore = expenses.length > LIMIT;
    const data = hasMore ? expenses.slice(0, LIMIT) : expenses;

    const nextCursor =
      hasMore && data.length
        ? Buffer.from(data[data.length - 1]._id.toString()).toString("base64")
        : null;

    return {
      data,
      pagination: {
        hasMore,
        nextCursor,
        limit: LIMIT,
      },
    };
  }

  async getExpensesForExport(labId: string, startDate?: string, endDate?: string) {
    const MAX_EXPORT = 5000;
    const settings = await this.labSettingsModel.findOne({ labId: new Types.ObjectId(labId) });
    if (!settings) throw new NotFoundException('Lab settings not found');

    const timeZone = settings.timezone || "Asia/Karachi";
    const filter: any = { labId: new Types.ObjectId(labId) };

    if (startDate && endDate) {
      const start = dayjs.tz(startDate, timeZone).startOf('day').toDate();
      const end = dayjs.tz(endDate, timeZone).add(1, 'day').startOf('day').toDate();
      filter.date = { $gte: start, $lt: end };
    }

    const expenses = await this.expenseModel
      .find(filter)
      .sort({ _id: -1 })
      .limit(MAX_EXPORT + 1)
      .lean();

    const truncated = expenses.length > MAX_EXPORT;
    const data = truncated ? expenses.slice(0, MAX_EXPORT) : expenses;

    return { expenses: data, truncated };
  }

  async updateExpense(
    expenseId: string,
    labId: string,
    dto: UpdateExpenseDto,
    editedBy: { _id: string; name: string },
  ) {
    const expense = await this.expenseModel.findOne({
      _id: new Types.ObjectId(expenseId),
      labId: new Types.ObjectId(labId),
    });

    if (!expense) throw new NotFoundException('Expense not found');

    // Capture previous values for audit trail
    const previousValues: Record<string, any> = {};
    const updatableFields = ['title', 'amount', 'category', 'paymentMethod', 'notes', 'date'] as const;

    for (const field of updatableFields) {
      if (dto[field] !== undefined && dto[field] !== expense[field]) {
        previousValues[field] = expense[field];
      }
    }

    if (Object.keys(previousValues).length === 0) {
      throw new BadRequestException('No changes detected');
    }

    // Push edit history entry
    expense.editHistory = expense.editHistory || [];
    expense.editHistory.push({
      editedBy: new Types.ObjectId(editedBy._id),
      editedByName: editedBy.name,
      reason: dto.editReason,
      previousValues,
      editedAt: new Date(),
    });

    // Apply changes
    if (dto.title !== undefined) expense.title = dto.title;
    if (dto.amount !== undefined) expense.amount = dto.amount;
    if (dto.category !== undefined) expense.category = dto.category;
    if (dto.paymentMethod !== undefined) expense.paymentMethod = dto.paymentMethod;
    if (dto.notes !== undefined) expense.notes = dto.notes;
    if (dto.date !== undefined) expense.date = dayjs(dto.date).toDate();

    await expense.save();
    return expense;
  }

}
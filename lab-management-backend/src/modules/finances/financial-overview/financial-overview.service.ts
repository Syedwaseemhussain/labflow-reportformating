import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Invoice } from '@modules/finances/invoices/schemas/invoice.schema';
import { Expense } from '@modules/finances/expense/schemas/expense.schema';
import { Doctor } from '@/modules/doctors/schemas/doctor.schema';
import { FinancialOverviewDto } from './dto/financial-overview.dto';

@Injectable()
export class FinanceService {
  constructor(
    @InjectModel(Invoice.name) private readonly invoiceModel: Model<Invoice>,
    @InjectModel(Expense.name) private readonly expenseModel: Model<Expense>,
    @InjectModel(Doctor.name) private readonly doctorModel: Model<Doctor>,
  ) {}

  async getFinancialOverview(labId: string, startDate?: Date, endDate?: Date): Promise<FinancialOverviewDto[]> {
      // Create date filters
      const dateFilter = {
          ...(startDate && endDate ? {
              $gte: startDate,
              $lte: endDate
          } : {})
      };

      const invoices = await this.invoiceModel.find({
          labId: new Types.ObjectId(labId),
          ...(startDate && endDate ? { createdAt: dateFilter } : {})
      }).lean();

      const expenses = await this.expenseModel.find({
          labId: new Types.ObjectId(labId),
          ...(startDate && endDate ? { date: dateFilter } : {})
      }).lean();

      const doctors = await this.doctorModel.find({
          labId: new Types.ObjectId(labId),
          ...(startDate && endDate ? {
              $or: [
                  { 'patients.visitDate': dateFilter },
                  { 'payments.date': dateFilter }
              ]
          } : {})
      }).lean();

    const incomeMap: Record<string, number> = {};
    const expenseMap: Record<string, number> = {};
    const commissionMap: Record<string, number> = {};
    const paidCommissionMap: Record<string, number> = {};

    // ✅ Income aggregation (Option 1 fix applied here)
    for (const inv of invoices) {
    const dateKey = new Date((inv as unknown as { createdAt: Date }).createdAt).toISOString().slice(0, 10);
      incomeMap[dateKey] = (incomeMap[dateKey] ?? 0) + (inv.totalAmount ?? 0);
    }

    // Expense aggregation
    for (const exp of expenses) {
      const dateKey = new Date(exp.date).toISOString().slice(0, 10);
      expenseMap[dateKey] = (expenseMap[dateKey] ?? 0) + (exp.amount ?? 0);
    }

    // Commission aggregation
    for (const doc of doctors) {
      if (doc.patients && Array.isArray(doc.patients)) {
        for (const p of doc.patients) {
          const dateKey = new Date(p.visitDate).toISOString().slice(0, 10);
          commissionMap[dateKey] = (commissionMap[dateKey] ?? 0) + (p.commissionEarned ?? 0);
        }
      }
      if (doc.payments && Array.isArray(doc.payments)) {
        for (const pay of doc.payments) {
          const dateKey = new Date(pay.date).toISOString().slice(0, 10);
          paidCommissionMap[dateKey] = (paidCommissionMap[dateKey] ?? 0) + (pay.amount ?? 0);
        }
      }
    }

    const allDates = new Set([
      ...Object.keys(incomeMap),
      ...Object.keys(expenseMap),
      ...Object.keys(commissionMap),
      ...Object.keys(paidCommissionMap),
    ]);

    const result: FinancialOverviewDto[] = Array.from(allDates).map((date) => ({
      date,
      income: incomeMap[date] ?? 0,
      expense: expenseMap[date] ?? 0,
      commission: commissionMap[date] ?? 0,
      paidCommission: paidCommissionMap[date] ?? 0,
    }));

    return result;
  }

}

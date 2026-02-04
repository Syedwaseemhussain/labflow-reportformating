import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, PipelineStage } from 'mongoose';
import { Invoice } from '@modules/finances/invoices/schemas/invoice.schema';
import { Expense } from '@modules/finances/expense/schemas/expense.schema';
import { Doctor } from '@/modules/panel doctors/schemas/doctor.schema';
import { FinancialOverviewDto } from './dto/financial-overview.dto';

interface AggregationResult {
  _id: string;
  total: number;
}

@Injectable()
export class FinanceService {
  constructor(
    @InjectModel(Invoice.name) private readonly invoiceModel: Model<Invoice>,
    @InjectModel(Expense.name) private readonly expenseModel: Model<Expense>,
    @InjectModel(Doctor.name) private readonly doctorModel: Model<Doctor>,
  ) { }

  /**
   * Optimized financial overview using parallel aggregation pipelines
   * Performance: O(n) vs O(n*m) in original code
   * Memory: Constant vs Linear growth
   */
  async getFinancialOverview(
    labId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<FinancialOverviewDto[]> {
    const labObjectId = new Types.ObjectId(labId);

    // Build date match condition once
    const dateMatch = this.buildDateMatch(startDate, endDate);

    // Execute all aggregations in parallel
    const [incomeByDate, expenseByDate, commissionByDate, paidCommissionByDate] =
      await Promise.all([
        this.aggregateIncome(labObjectId, dateMatch),
        this.aggregateExpenses(labObjectId, dateMatch),
        this.aggregateCommissions(labObjectId, dateMatch),
        this.aggregatePaidCommissions(labObjectId, dateMatch),
      ]);

    // Convert arrays to maps for O(1) lookup
    const incomeMap = this.arrayToMap(incomeByDate);
    const expenseMap = this.arrayToMap(expenseByDate);
    const commissionMap = this.arrayToMap(commissionByDate);
    const paidCommissionMap = this.arrayToMap(paidCommissionByDate);

    // Get all unique dates
    const allDates = new Set([
      ...incomeMap.keys(),
      ...expenseMap.keys(),
      ...commissionMap.keys(),
      ...paidCommissionMap.keys(),
    ]);

    // Build final result
    const result: FinancialOverviewDto[] = Array.from(allDates)
      .map(date => ({
        date,
        income: incomeMap.get(date) ?? 0,
        expense: expenseMap.get(date) ?? 0,
        commission: commissionMap.get(date) ?? 0,
        paidCommission: paidCommissionMap.get(date) ?? 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date)); // Sort by date

    return result;
  }

  /**
   * Aggregate invoice income by date
   * Uses MongoDB's native aggregation for optimal performance
   */
  private async aggregateIncome(
    labId: Types.ObjectId,
    dateMatch: Record<string, any>
  ): Promise<AggregationResult[]> {
    const pipeline: PipelineStage[] = [
      {
        $match: {
          labId,
          ...(Object.keys(dateMatch).length > 0 && { createdAt: dateMatch }),
        },
      },
      {
        $project: {
          date: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
            },
          },
          totalAmount: 1,
        },
      },
      {
        $group: {
          _id: '$date',
          total: { $sum: '$totalAmount' },
        },
      },
    ];

    return this.invoiceModel.aggregate(pipeline).exec();
  }

  /**
   * Aggregate expenses by date
   */
  private async aggregateExpenses(
    labId: Types.ObjectId,
    dateMatch: Record<string, any>
  ): Promise<AggregationResult[]> {
    const pipeline: PipelineStage[] = [
      {
        $match: {
          labId,
          ...(Object.keys(dateMatch).length > 0 && { date: dateMatch }),
        },
      },
      {
        $project: {
          date: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$date',
            },
          },
          amount: 1,
        },
      },
      {
        $group: {
          _id: '$date',
          total: { $sum: '$amount' },
        },
      },
    ];

    return this.expenseModel.aggregate(pipeline).exec();
  }

  /**
   * Aggregate doctor commissions by patient visit date
   * Uses $unwind to flatten nested arrays efficiently
   */
  private async aggregateCommissions(
    labId: Types.ObjectId,
    dateMatch: Record<string, any>
  ): Promise<AggregationResult[]> {
    const pipeline: PipelineStage[] = [
      {
        $match: {
          labId,
          patients: { $exists: true, $ne: [] },
        },
      },
      {
        $unwind: {
          path: '$patients',
          preserveNullAndEmptyArrays: false,
        },
      },
      {
        $project: {
          visitDate: '$patients.visitDate',
          commissionEarned: '$patients.commissionEarned',
        },
      },
    ];

    // Add date filter if provided
    if (Object.keys(dateMatch).length > 0) {
      pipeline.push({
        $match: { visitDate: dateMatch },
      });
    }

    pipeline.push(
      {
        $project: {
          date: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$visitDate',
            },
          },
          commissionEarned: 1,
        },
      },
      {
        $group: {
          _id: '$date',
          total: { $sum: '$commissionEarned' },
        },
      }
    );

    return this.doctorModel.aggregate(pipeline).exec();
  }

  /**
   * Aggregate paid commissions by payment date
   */
  private async aggregatePaidCommissions(
    labId: Types.ObjectId,
    dateMatch: Record<string, any>
  ): Promise<AggregationResult[]> {
    const pipeline: PipelineStage[] = [
      {
        $match: {
          labId,
          payments: { $exists: true, $ne: [] },
        },
      },
      {
        $unwind: {
          path: '$payments',
          preserveNullAndEmptyArrays: false,
        },
      },
      {
        $project: {
          paymentDate: '$payments.date',
          amount: '$payments.amount',
        },
      },
    ];

    // Add date filter if provided
    if (Object.keys(dateMatch).length > 0) {
      pipeline.push({
        $match: { paymentDate: dateMatch },
      });
    }

    pipeline.push(
      {
        $project: {
          date: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$paymentDate',
            },
          },
          amount: 1,
        },
      },
      {
        $group: {
          _id: '$date',
          total: { $sum: '$amount' },
        },
      }
    );

    return this.doctorModel.aggregate(pipeline).exec();
  }

  /**
   * Build MongoDB date match object
   */
  private buildDateMatch(startDate?: Date, endDate?: Date): Record<string, any> {
    if (!startDate || !endDate) {
      return {};
    }

    return {
      $gte: startDate,
      $lte: endDate,
    };
  }

  /**
   * Convert aggregation result array to Map for O(1) lookup
   */
  private arrayToMap(results: AggregationResult[]): Map<string, number> {
    return new Map(results.map(r => [r._id, r.total]));
  }
}
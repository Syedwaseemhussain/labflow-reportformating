// src/modules/dashboards/owner_dashboard/owner_dashboard.service.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';
import { Expense, ExpenseDocument } from '@modules/finances/expense/schemas/expense.schema';
import { OwnerDashboardStatsDto } from './dto/get-owner-dashboard-stats.dto';
import { LabSettings, LabSettingsDocument } from '@modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { Doctor, DoctorDocument } from '@modules/doctors/schemas/doctor.schema';
import { RevenueChartDto } from './dto/revenue-chart.dto';

const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');
dayjs.extend(utc);
dayjs.extend(timezone);

@Injectable()
export class OwnerDashboardService {
  constructor(
    @InjectModel(PatientTest.name)
    private readonly patientTestModel: Model<PatientTestDocument>,
    @InjectModel(Invoice.name)
    private readonly invoiceModel: Model<InvoiceDocument>,
    @InjectModel(Expense.name)
    private readonly expenseModel: Model<ExpenseDocument>,
    @InjectModel(LabSettings.name)
    private readonly labSettingsModel: Model<LabSettingsDocument>,
    @InjectModel(Doctor.name)
    private readonly doctorModel: Model<DoctorDocument>,
  ) {}

  /**
   * Accepts UTC date strings for startDate, endDate.
   * Filters using UTC, labels/grouping in lab's timezone.
   */
  async getOwnerDashboardStats(labId: string, startDate: string, endDate: string): Promise<OwnerDashboardStatsDto> {
    const settings = await this.labSettingsModel.findOne({ labId: new Types.ObjectId(labId) });
    if (!settings) throw new Error('Lab settings not found');

    const timeZone = settings.timezone || 'Asia/Karachi';
    const operationalCategories = settings.operationalCategories || [];

    // Parse input dates as UTC (coming from frontend already in UTC)
    const utcStart = new Date(startDate);
    const utcEnd = new Date(endDate);

    const [
      totalTests,
      avgTestCostAgg,
      uniquePatients,
      deptAgg,
      revenueAgg,
      unpaidAgg,
      salaryAgg,
      opAgg,
      commissionAgg,
    ] = await Promise.all([
      // Always filter with UTC
      this.patientTestModel.countDocuments({
        lab: new Types.ObjectId(labId),
        visitDate: { $gte: utcStart, $lte: utcEnd }
      }),
      this.patientTestModel.aggregate([
        { $match: {
          lab: new Types.ObjectId(labId),
          visitDate: { $gte: utcStart, $lte: utcEnd }
        }},
        { $group: { _id: null, avg: { $avg: '$price' } } },
      ]),
      this.patientTestModel.distinct('patient', {
        lab: new Types.ObjectId(labId),
        visitDate: { $gte: utcStart, $lte: utcEnd }
      }),
      this.patientTestModel.aggregate([
        { $match: {
          lab: new Types.ObjectId(labId),
          visitDate: { $gte: utcStart, $lte: utcEnd }
        }},
        { $lookup: { from: 'labtests', localField: 'test', foreignField: '_id', as: 'labTestDetails' } },
        { $lookup: { from: 'globaltests', localField: 'test', foreignField: '_id', as: 'globalTestDetails' } },
        {
          $addFields: {
            testDetails: {
              $cond: [
                { $gt: [{ $size: "$labTestDetails" }, 0] },
                { $arrayElemAt: ["$labTestDetails", 0] },
                { $arrayElemAt: ["$globalTestDetails", 0] }
              ]
            }
          }
        },
        {
          $group: {
            _id: "$testDetails.testName",
            count: { $sum: 1 },
            revenue: { $sum: "$price" }
          }
        },
        { $sort: { count: -1 } },
        { $project: { _id: 0, testName: "$_id", count: 1, revenue: 1 } },
      ]),

      // Financial data (invoices/expenses) also filtered with UTC!
      this.invoiceModel.aggregate([
        { $match: {
          labId: new Types.ObjectId(labId),
          createdAt: { $gte: utcStart, $lte: utcEnd }
        }},
        { $group: { _id: null, total: { $sum: '$paidAmount' } } },
      ]),
      this.invoiceModel.aggregate([
        { $match: {
          labId: new Types.ObjectId(labId),
          createdAt: { $gte: utcStart, $lte: utcEnd }
        }},
        { $group: { _id: null, unpaid: { $sum: { $subtract: ['$totalAmount', '$paidAmount'] } } } }
      ]),
      this.expenseModel.aggregate([
        { $match: {
          labId: new Types.ObjectId(labId),
          category: 'Salary',
          createdAt: { $gte: utcStart, $lte: utcEnd }
        }},
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      this.expenseModel.aggregate([
        { $match: {
          labId: new Types.ObjectId(labId),
          category: { $in: operationalCategories },
          createdAt: { $gte: utcStart, $lte: utcEnd }
        }},
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      this.doctorModel.aggregate([
        { $match: { labId: new Types.ObjectId(labId) } },
        { $unwind: { path: '$payments', preserveNullAndEmptyArrays: true } },
        // Optionally: payments also by createdAt if needed, else sum all
        { $group: { _id: null, total: { $sum: { $ifNull: ['$payments.amount', 0] } } } },
      ])
    ]);

    const totalRevenue = revenueAgg?.[0]?.total || 0;
    const unpaidAmount = unpaidAgg?.[0]?.unpaid || 0;
    const staffSalaries = salaryAgg?.[0]?.total || 0;
    const operationalCosts = opAgg?.[0]?.total || 0;
    const doctorCommission = commissionAgg?.[0]?.total || 0;

    const netProfit = totalRevenue - (operationalCosts + staffSalaries + doctorCommission + unpaidAmount);

    return {
      totalTests: { value: totalTests, trend: 0 },
      revenue: { value: totalRevenue, trend: 0 },
      avgTestCost: { value: Number(avgTestCostAgg?.[0]?.avg?.toFixed(2)) || 0, trend: 0 },
      activePatients: { value: uniquePatients.length, trend: 0 },
      departmentStats: deptAgg,
      financialSummary: {
        totalRevenue,
        operationalCosts,
        staffSalaries,
        doctorCommission,
        unpaidAmount,
        netProfit,
      },
    };
  }

  /**
   * Revenue chart for dashboard – uses lab's timezone for group labels, UTC for filtering.
   */
  async getRevenueChart(labId: string, startDate: string, endDate: string): Promise<RevenueChartDto[]> {
    const settings = await this.labSettingsModel.findOne({ labId: new Types.ObjectId(labId) });
    if (!settings) throw new Error("Lab settings not found");

    const timeZone = settings.timezone || "Asia/Karachi";
    const utcStart = new Date(startDate);
    const utcEnd = new Date(endDate);

    const groupFormat = {
      $dateToString: {
        format: "%Y-%m-%d",
        date: "$createdAt",
        timezone: timeZone
      }
    };

    const revenueAgg = await this.invoiceModel.aggregate([
      { $match: {
        labId: new Types.ObjectId(labId),
        createdAt: { $gte: utcStart, $lte: utcEnd }
      }},
      { $group: {
        _id: groupFormat,
        revenue: { $sum: "$paidAmount" }
      }},
      { $sort: { _id: 1 } }
    ]);

    const expenseAgg = await this.expenseModel.aggregate([
      { $match: {
        labId: new Types.ObjectId(labId),
        createdAt: { $gte: utcStart, $lte: utcEnd }
      }},
      { $group: {
        _id: groupFormat,
        expenses: { $sum: "$amount" }
      }},
      { $sort: { _id: 1 } }
    ]);

    const combinedResults: RevenueChartDto[] = [];

    // Merge by date
    const allDates = new Set([
      ...revenueAgg.map(item => item._id),
      ...expenseAgg.map(item => item._id)
    ]);

    Array.from(allDates).sort().forEach(date => {
      const revenueItem = revenueAgg.find(item => item._id === date);
      const expenseItem = expenseAgg.find(item => item._id === date);

      combinedResults.push({
        date,
        revenue: revenueItem?.revenue || 0,
        expenses: expenseItem?.expenses || 0
      });
    });

    return combinedResults;
  }
}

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
  ) { }

  /**
   * Accepts UTC date strings for startDate, endDate.
   * Filters using UTC, labels/grouping in lab's timezone.
   */
  async getOwnerDashboardStats(
    labId: string,
    startDate: string,
    endDate: string
  ): Promise<OwnerDashboardStatsDto> {
    const settings = await this.labSettingsModel.findOne({ labId: new Types.ObjectId(labId) });
    if (!settings) throw new Error("Lab settings not found");

    const labObjectId = new Types.ObjectId(labId);
    const utcStart = new Date(startDate);
    const utcEnd = new Date(endDate);

    // ✅ 3 parallel pipelines only
    const [testStats, invoiceStats, expenseStats, doctorStats] = await Promise.all([
      // 1. Patient test statistics
      this.patientTestModel.aggregate([
        {
          $match: { lab: labObjectId, visitDate: { $gte: utcStart, $lte: utcEnd } },
        },
        {
          $facet: {
            totalTests: [{ $count: "count" }],
            avgTestCost: [{ $group: { _id: null, avg: { $avg: "$price" } } }],
            uniquePatients: [{ $group: { _id: "$patient" } }, { $count: "count" }],
            departmentStats: [
              {
                $lookup: {
                  from: "labtests",
                  localField: "test",
                  foreignField: "_id",
                  as: "labTestDetails",
                },
              },
              {
                $lookup: {
                  from: "globaltests",
                  localField: "test",
                  foreignField: "_id",
                  as: "globalTestDetails",
                },
              },
              {
                $addFields: {
                  testDetails: {
                    $cond: [
                      { $gt: [{ $size: "$labTestDetails" }, 0] },
                      { $arrayElemAt: ["$labTestDetails", 0] },
                      { $arrayElemAt: ["$globalTestDetails", 0] },
                    ],
                  },
                },
              },
              {
                $group: {
                  _id: "$testDetails.testName",
                  count: { $sum: 1 },
                  revenue: { $sum: "$price" },
                },
              },
              { $sort: { count: -1 } },
              { $limit: 7 },
              { $project: { _id: 0, testName: "$_id", count: 1, revenue: 1 } },
            ],
          },
        },
      ]),

      // 2. Invoice stats (revenue + unpaid in one scan)
      this.invoiceModel.aggregate([
        {
          $match: { labId: labObjectId, createdAt: { $gte: utcStart, $lte: utcEnd } },
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$paidAmount" },
            unpaidAmount: { $sum: { $subtract: ["$totalAmount", "$paidAmount"] } },
          },
        },
      ]),

      // 3. Expense stats (salary + operational in one scan)
      this.expenseModel.aggregate([
        {
          $match: { labId: labObjectId, createdAt: { $gte: utcStart, $lte: utcEnd } },
        },
        {
          $group: {
            _id: "$category",
            total: { $sum: "$amount" },
          },
        },
      ]),

      // 4. Doctor commission
      this.doctorModel.aggregate([
        { $match: { labId: labObjectId } },
        { $unwind: { path: "$payments", preserveNullAndEmptyArrays: true } },
        { $match: { "payments.date": { $gte: utcStart, $lte: utcEnd } } },
        {
          $group: { _id: null, doctorCommission: { $sum: { $ifNull: ["$payments.amount", 0] } } },
        },
      ]),
    ]);

    // Extract results
    const t = testStats[0] || {};
    const i = invoiceStats[0] || {};
    const e = expenseStats || [];
    const d = doctorStats[0] || {};

    const staffSalaries =
      e.find((x) => x._id === "Salary")?.total || 0;
    const operationalCosts =
      e.filter((x) => x._id !== "Salary" && x._id !== "Doctor Commission")
        .reduce((sum, x) => sum + x.total, 0);

    const totalRevenue = i.totalRevenue || 0;
    const unpaidAmount = i.unpaidAmount || 0;
    const doctorCommission = d.doctorCommission || 0;

    const netProfit =
      totalRevenue - (staffSalaries + operationalCosts + doctorCommission + unpaidAmount);

    return {
      totalTests: { value: t.totalTests?.[0]?.count || 0, trend: 0 },
      revenue: { value: totalRevenue, trend: 0 },
      avgTestCost: { value: Number(t.avgTestCost?.[0]?.avg?.toFixed(2)) || 0, trend: 0 },
      activePatients: { value: t.uniquePatients?.[0]?.count || 0, trend: 0 },
      departmentStats: t.departmentStats || [],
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
      {
        $match: {
          labId: new Types.ObjectId(labId),
          createdAt: { $gte: utcStart, $lte: utcEnd }
        }
      },
      {
        $group: {
          _id: groupFormat,
          revenue: { $sum: "$paidAmount" }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const expenseAgg = await this.expenseModel.aggregate([
      {
        $match: {
          labId: new Types.ObjectId(labId),
          createdAt: { $gte: utcStart, $lte: utcEnd }
        }
      },
      {
        $group: {
          _id: groupFormat,
          expenses: { $sum: "$amount" }
        }
      },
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

// src/modules/dashboards/owner_dashboard/owner_dashboard.service.ts
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';
import { Expense, ExpenseDocument } from '@modules/finances/expense/schemas/expense.schema';
import { OwnerDashboardStatsDto } from './dto/get-owner-dashboard-stats.dto';
import { LabSettings, LabSettingsDocument } from '@modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { Doctor, DoctorDocument } from '@/modules/panel doctors/schemas/doctor.schema';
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
    const settings = await this.labSettingsModel.findOne({
      labId: new Types.ObjectId(labId),
    });
    if (!settings) throw new Error("Lab settings not found");
    const labTimezone = settings.timezone || "Asia/Karachi";

    const labObjectId = new Types.ObjectId(labId);
    const start = dayjs.utc(startDate).tz(labTimezone).startOf('day').toDate();
    const end = dayjs.utc(endDate).tz(labTimezone).endOf('day').toDate();
    const { prevStart, prevEnd } = this.makePreviousRange(start, end);

    const activeTestsMatch = {
      lab: labObjectId,
      status: { $ne: "cancelled" }  // ✅ YAHAN ADD KAREN
    };

    const [
      // 1) Tests (current / previous)
      testResults,
      // 2) Unique patients (current / previous)
      patientResults,
      // 3) Revenue & unpaid (current / previous)
      revenueResults,
      // 4) Doctor commission (current / previous)
      commissionResults,
      // 5) Expenses (current only)
      expenseStats,
      // 6) AvgTestCost + DepartmentStats (current only)
      analysisAgg,
    ] = await Promise.all([
      // 1. Tests count (facet)
      this.patientTestModel.aggregate([
        {
          $facet: {
            current: [
              {
                $match: {
                  ...activeTestsMatch,
                  visitDate: { $gte: start, $lte: end }
                }
              },
              { $count: "count" },
            ],
            previous: [
              {
                $match: {
                  ...activeTestsMatch,
                  visitDate: { $gte: prevStart, $lte: prevEnd }
                }
              },
              { $count: "count" },
            ],
          },
        },
      ]),

      // 2. Unique patients (single pass over union window)
      this.patientTestModel.aggregate([
        {
          $match: {
            ...activeTestsMatch,
            visitDate: { $gte: prevStart, $lte: end }
          }
        },
        {
          $project: {
            patient: 1,
            period: {
              $cond: [
                { $and: [{ $gte: ["$visitDate", start] }, { $lte: ["$visitDate", end] }] },
                "current",
                "previous",
              ],
            },
          },
        },
        { $group: { _id: { patient: "$patient", period: "$period" } } },
        { $group: { _id: "$_id.period", count: { $sum: 1 } } },
      ]),

      // 3. Revenue & unpaid (single aggregation)
      this.invoiceModel.aggregate([
        { $match: { labId: labObjectId, createdAt: { $gte: prevStart, $lte: end } } },
        {
          $project: {
            createdAt: 1,
            paid: { $ifNull: ["$paidAmount", 0] },
            unpaid: {
              $subtract: [{ $ifNull: ["$totalAmount", 0] }, { $ifNull: ["$paidAmount", 0] }],
            },
          },
        },
        {
          $group: {
            _id: null,
            currentPaid: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ["$createdAt", start] }, { $lte: ["$createdAt", end] }] },
                  "$paid",
                  0,
                ],
              },
            },
            prevPaid: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ["$createdAt", prevStart] }, { $lte: ["$createdAt", prevEnd] }] },
                  "$paid",
                  0,
                ],
              },
            },
            currentUnpaid: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ["$createdAt", start] }, { $lte: ["$createdAt", end] }] },
                  "$unpaid",
                  0,
                ],
              },
            },
            prevUnpaid: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ["$createdAt", prevStart] }, { $lte: ["$createdAt", prevEnd] }] },
                  "$unpaid",
                  0,
                ],
              },
            },
          },
        },
      ]),

      // 4. Doctor commission (single aggregation)
      this.doctorModel.aggregate([
        { $match: { labId: labObjectId } },
        { $unwind: "$payments" },
        { $match: { "payments.date": { $gte: prevStart, $lte: end } } },
        {
          $group: {
            _id: null,
            current: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ["$payments.date", start] }, { $lte: ["$payments.date", end] }] },
                  { $ifNull: ["$payments.amount", 0] },
                  0,
                ],
              },
            },
            previous: {
              $sum: {
                $cond: [
                  { $and: [{ $gte: ["$payments.date", prevStart] }, { $lte: ["$payments.date", prevEnd] }] },
                  { $ifNull: ["$payments.amount", 0] },
                  0,
                ],
              },
            },
          },
        },
      ]),

      // 5. Expenses (current only)
      this.expenseModel.aggregate([
        { $match: { labId: labObjectId, createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: "$category", total: { $sum: "$amount" } } },
      ]),

      // 6. AvgTestCost + DepartmentStats (current only)
      this.patientTestModel.aggregate([
        {
          $match: {
            ...activeTestsMatch,
            visitDate: { $gte: start, $lte: end }
          }
        },
        {
          $facet: {
            avgTestCost: [{ $group: { _id: null, avg: { $avg: "$price" } } }],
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
    ]);

    // ---- parse results

    const testsFacet = testResults[0] || {};
    const currentTests = testsFacet.current?.[0]?.count || 0;
    const prevTests = testsFacet.previous?.[0]?.count || 0;

    const patientsByPeriod = Object.fromEntries(
      (patientResults as any[]).map((r: any) => [r._id, r.count])
    );
    const currentPatients = patientsByPeriod.current || 0;
    const prevPatients = patientsByPeriod.previous || 0;

    const revenueAgg = revenueResults[0] || {};
    const currentRevenue = revenueAgg.currentPaid || 0;
    const prevRevenue = revenueAgg.prevPaid || 0;
    const currentUnpaid = revenueAgg.currentUnpaid || 0;
    const prevUnpaid = revenueAgg.prevUnpaid || 0;

    const commissionAgg = commissionResults[0] || {};
    const currentCommission = commissionAgg.current || 0;
    const prevCommission = commissionAgg.previous || 0;

    const avgBlock = analysisAgg[0] || {};
    const avgTestCostValue = Number(avgBlock.avgTestCost?.[0]?.avg?.toFixed(2)) || 0;
    const departmentData = avgBlock.departmentStats || [];

    const expenses = expenseStats || [];
    const staffSalaries =
      expenses.find((x: any) => x._id === "Salary")?.total || 0;
    const operationalCosts = expenses
      .filter((x: any) => x._id !== "Salary" && x._id !== "Doctor Commission")
      .reduce((sum: number, x: any) => sum + x.total, 0);

    // ---- trends (5 cards)
    const totalTests = this.calcTrend(currentTests, prevTests);
    const revenue = this.calcTrend(currentRevenue, prevRevenue);
    const activePatients = this.calcTrend(currentPatients, prevPatients);
    const pendingPayments = this.calcTrend(currentUnpaid, prevUnpaid);     // ✅ FIXED
    const referralCommission = this.calcTrend(currentCommission, prevCommission);

    // Cash-view profit (same definition you used earlier)
    const netProfit = currentRevenue - (staffSalaries + operationalCosts + currentCommission + currentUnpaid);

    return {
      totalTests,
      revenue,
      activePatients,
      pendingPayments,        // ✅ StatWithTrend, not number
      referralCommission,     // ✅ StatWithTrend
      // avgTestCost: { value: avgTestCostValue, trend: 0 },
      departmentStats: departmentData,
      financialSummary: {
        totalRevenue: currentRevenue,
        operationalCosts,
        staffSalaries,
        doctorCommission: currentCommission,
        unpaidAmount: currentUnpaid,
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
          createdAt: { $gte: utcStart, $lte: utcEnd },
          paymentStatus: { $ne: "Cancelled" }  // ✅ CANCELLED INVOICES EXCLUDE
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

  //-------------------Calculate Trends on dash board----------------
  private calcTrend(current: number, prev: number) {
    if (prev === 0) {
      // Handle division by zero more intentionally
      return {
        value: current,
        difference: current - prev,
        trend: current > 0 ? 100 : 0
      };
    }

    const difference = current - prev;
    const trend = (difference / prev) * 100;
    return { value: current, difference, trend };
  }

  private makePreviousRange(start: Date, end: Date) {
    const periodMs = end.getTime() - start.getTime();
    const prevEnd = new Date(start.getTime() - 1);           // just before current start
    const prevStart = new Date(prevEnd.getTime() - periodMs); // same length
    return { prevStart, prevEnd };
  }

  // ------------------------------------- Daily Summary (uses only injected models) -------------------------------------

  async getDailySummary(labId: string, date?: string) {
    const labObjectId = new Types.ObjectId(labId);

    // 1) Lab timezone (fallback: Asia/Karachi)
    const settings = await this.labSettingsModel.findOne({ labId: labObjectId });
    const tz = settings?.timezone || "Asia/Karachi";

    // 2) Date handling (safe check with fallback)
    let target;
    if (date && dayjs(date).isValid()) {
      target = dayjs.tz(date, tz);
    } else {
      target = dayjs().tz(tz);
    }

    const startOfDayUtc = target.startOf("day").utc().toDate();
    const endOfDayUtc = target.endOf("day").utc().toDate();

    // 3) Queries in parallel
    const [
      totalTests,
      newPatientsAgg,
      activePatientsAgg,
      topTestsAgg,
      revenueAndPendingAgg,
      expensesAgg,
      doctorCommissionAgg,
    ] = await Promise.all([
      // (A) Total tests
      this.patientTestModel.countDocuments({
        lab: labObjectId,
        visitDate: { $gte: startOfDayUtc, $lte: endOfDayUtc },
      }),

      // (B) New patients today
      this.patientTestModel.aggregate([
        { $match: { lab: labObjectId, visitDate: { $gte: startOfDayUtc, $lte: endOfDayUtc } } },
        { $group: { _id: "$patient" } },
        { $count: "count" },
      ]),

      // (C) Active patients (all-time distinct)
      this.patientTestModel.aggregate([
        { $match: { lab: labObjectId } },
        { $group: { _id: "$patient" } },
        { $count: "count" },
      ]),

      // (D) Top 5 tests today
      this.patientTestModel.aggregate([
        { $match: { lab: labObjectId, visitDate: { $gte: startOfDayUtc, $lte: endOfDayUtc } } },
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
            revenue: { $sum: { $ifNull: ["$price", 0] } },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),

      // (E) Revenue & Pending
      this.invoiceModel.aggregate([
        { $match: { labId: labObjectId, createdAt: { $gte: startOfDayUtc, $lte: endOfDayUtc } } },
        {
          $project: {
            paid: { $ifNull: ["$paidAmount", 0] },
            unpaid: {
              $subtract: [
                { $ifNull: ["$totalAmount", 0] },
                { $ifNull: ["$paidAmount", 0] },
              ],
            },
          },
        },
        {
          $group: {
            _id: null,
            paid: { $sum: "$paid" },
            unpaid: { $sum: "$unpaid" },
          },
        },
      ]),

      // (F) Expenses
      this.expenseModel.aggregate([
        { $match: { labId: labObjectId, createdAt: { $gte: startOfDayUtc, $lte: endOfDayUtc } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),

      // (G) Doctor commission
      this.doctorModel.aggregate([
        { $match: { labId: labObjectId } },
        { $unwind: "$payments" },
        { $match: { "payments.date": { $gte: startOfDayUtc, $lte: endOfDayUtc } } },
        {
          $group: {
            _id: null,
            total: { $sum: { $ifNull: ["$payments.amount", 0] } },
          },
        },
      ]),
    ]);

    // 4) Safe extraction
    const newPatients = newPatientsAgg?.[0]?.count || 0;
    const activePatients = activePatientsAgg?.[0]?.count || 0;

    const revenuePaid = revenueAndPendingAgg?.[0]?.paid || 0;
    const pendingAmount = revenueAndPendingAgg?.[0]?.unpaid || 0;

    const expenses = expensesAgg?.[0]?.total || 0;
    const doctorCommission = doctorCommissionAgg?.[0]?.total || 0;

    // TODO: Inventory integration
    const inventoryConsumption = 0;
    const lowStockItems: any[] = [];

    const netProfit = revenuePaid - (expenses + doctorCommission + inventoryConsumption);

    // 5) Final response
    return {
      date: target.format("YYYY-MM-DD"),
      metrics: {
        totalTests,
        revenue: revenuePaid,
        newPatients,
        activePatients,
        pendingPayments: pendingAmount,
        expenses,
        inventoryConsumption,
        doctorCommission,
        netProfit,
        topTest: topTestsAgg?.[0]?._id || "N/A",
        criticalAlerts: lowStockItems.length,
      },
      topTests: (topTestsAgg || []).map((t: any) => ({
        name: t._id,
        count: t.count,
        percentage: totalTests > 0 ? Math.round((t.count / totalTests) * 100) : 0,
        revenue: t.revenue || 0,
      })),
      paymentStatus: {
        paid: revenuePaid,
        pending: pendingAmount,
        total: revenuePaid + pendingAmount,
      },
      lowStockItems,
      summary: {
        dateRange: { start: startOfDayUtc, end: endOfDayUtc },
        labId,
        timezone: tz,
        generatedAt: new Date(),
      },
    };
  }


}

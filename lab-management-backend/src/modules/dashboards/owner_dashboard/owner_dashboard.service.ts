import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';
import { Expense, ExpenseDocument } from '@modules/finances/expense/schemas/expense.schema';
import { OwnerDashboardStatsDto } from './dto/get-owner-dashboard-stats.dto';
import { LabSettings, LabSettingsDocument } from '@modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { Doctor, DoctorDocument } from '@modules/doctors/schemas/doctor.schema';

// ✅ Fix: Use require() for compatibility with NestJS/CommonJS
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

async getOwnerDashboardStats(labId: string, startDate: string, endDate: string): Promise<OwnerDashboardStatsDto> {
    const settings = await this.labSettingsModel.findOne({ labId: labId });
    if (!settings) throw new Error('Lab settings not found');

    const timeZone = settings.timezone || 'Asia/Karachi';
    const start = dayjs.tz(startDate, timeZone).startOf('day').toDate();
    const end = dayjs.tz(endDate, timeZone).endOf('day').toDate();
    const operationalCategories = settings.operationalCategories || [];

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
      this.patientTestModel.countDocuments({ lab: labId, visitDate: { $gte: start, $lte: end } }),
      this.patientTestModel.aggregate([
        { $match: { lab: new Types.ObjectId(labId), visitDate: { $gte: start, $lte: end } } },
        { $group: { _id: null, avg: { $avg: '$price' } } },
      ]),
      this.patientTestModel.distinct('patient', { lab: new Types.ObjectId(labId), visitDate: { $gte: start, $lte: end } }),
      this.patientTestModel.aggregate([
        { $match: { lab: new Types.ObjectId(labId), visitDate: { $gte: start, $lte: end } } },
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
      this.invoiceModel.aggregate([
        { $match: { labId, createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: null, total: { $sum: '$paidAmount' } } },
      ]),
      this.invoiceModel.aggregate([
        { $match: { labId, createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: null, unpaid: { $sum: { $subtract: ['$totalAmount', '$paidAmount'] } } } },
      ]),
      this.expenseModel.aggregate([
        { $match: { labId, category: 'Salary', createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      this.expenseModel.aggregate([
        { $match: { labId, category: { $in: operationalCategories }, createdAt: { $gte: start, $lte: end } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      this.doctorModel.aggregate([
        { $match: { labId } },
        { $unwind: { path: '$payments', preserveNullAndEmptyArrays: true } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$payments.amount', 0] } } } },
      ]),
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


  async getRevenueChart(labId: string, startDate: string, endDate: string) {
    const settings = await this.labSettingsModel.findOne({ labId });
    if (!settings) throw new Error("Lab settings not found");

    const timeZone = settings.timezone || "Asia/Karachi";

    const start = dayjs.tz(startDate, timeZone).startOf("day").toDate();
    const end = dayjs.tz(endDate, timeZone).endOf("day").toDate();

    const groupFormat = {
      $dayOfMonth: { date: "$createdAt", timezone: timeZone },
    };

    const revenueAgg = await this.invoiceModel.aggregate([
      { $match: { labId, createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: groupFormat, revenue: { $sum: "$paidAmount" } } },
    ]);

    const expenseAgg = await this.expenseModel.aggregate([
      { $match: { labId, createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: groupFormat, expenses: { $sum: "$amount" } } },
    ]);

    const combinedMap = new Map<string, any>();

    for (const rev of revenueAgg) {
      combinedMap.set(rev._id.toString(), {
        name: rev._id.toString(),
        revenue: rev.revenue,
        expenses: 0,
      });
    }

    for (const exp of expenseAgg) {
      if (combinedMap.has(exp._id.toString())) {
        combinedMap.get(exp._id.toString()).expenses = exp.expenses;
      } else {
        combinedMap.set(exp._id.toString(), {
          name: exp._id.toString(),
          revenue: 0,
          expenses: exp.expenses,
        });
      }
    }

    return Array.from(combinedMap.values());
  }

  }


import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PatientTest, PatientTestDocument } from '@/patient-test/schemas/patient-test.schema';
import { Invoice, InvoiceDocument } from '@/invoice/schemas/invoice.schema';
import { Expense, ExpenseDocument } from '@/expense/schemas/expense.schema';
import { OwnerDashboardStatsDto } from './dto/get-owner-dashboard-stats.dto';
import { LabSettings, LabSettingsDocument } from '@/lab-settings/schemas/lab-settings.schema';
import { Doctor, DoctorDocument } from '@/doctors/schemas/doctor.schema';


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

  async getOwnerDashboardStats(labId: string, period: string): Promise<OwnerDashboardStatsDto> {

     // ✅ Fetch lab settings using labId
        const settings = await this.labSettingsModel.findOne({ labId: labId });
        if (!settings) throw new Error('Lab settings not found');
        const timeZone = settings.timezone || 'Asia/Karachi'; // fallback
    const { getPeriodRange } = require('../utils/getPeriodRange');
    const { startDate, endDate } = getPeriodRange(period, timeZone);// or use lab.timeZone if dynamic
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
      this.patientTestModel.countDocuments({ lab: labId, visitDate: { $gte: startDate, $lte: endDate } }),
      this.patientTestModel.aggregate([
        { $match: { lab: new Types.ObjectId(labId), visitDate: { $gte: startDate, $lte: endDate } } },
        { $group: { _id: null, avg: { $avg: '$price' } } }
      ]),
      this.patientTestModel.distinct('patient', { lab: new Types.ObjectId(labId), visitDate: { $gte: startDate, $lte: endDate } }),
      this.patientTestModel.aggregate([
        { $match: { lab: new Types.ObjectId(labId), visitDate: { $gte: startDate, $lte: endDate } } },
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
        { $sort: { count: -1 } }, // 👈 optional: sort by highest count
        { $project: { _id: 0, testName: "$_id", count: 1, revenue: 1 } }
      ]),



      this.invoiceModel.aggregate([
        { $match: { labId: labId, createdAt: { $gte: startDate, $lte: endDate } } },
        { $group: { _id: null, total: { $sum: '$paidAmount' } } }
      ]),
      this.invoiceModel.aggregate([
        { $match: { labId: labId, createdAt: { $gte: startDate, $lte: endDate } } },
        { $group: { _id: null, unpaid: { $sum: { $subtract: ['$totalAmount', '$paidAmount'] } } } }
      ]),
      this.expenseModel.aggregate([
        { $match: { labId: labId, category: 'Salary', createdAt: { $gte: startDate, $lte: endDate } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      this.expenseModel.aggregate([
        { $match: { labId: labId, category: { $in: operationalCategories }, createdAt: { $gte: startDate, $lte: endDate } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      this.doctorModel.aggregate([
        { $match: { labId: labId } },
        { $unwind: { path: '$payments', preserveNullAndEmptyArrays: true } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$payments.amount', 0] } } } }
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

  async getRevenueChart(labId: string, period: string) {
      const { getPeriodRange } = require('../utils/getPeriodRange');
      const settingsTimeZone = 'Asia/Karachi'; // or fetch from lab settings
      const { startDate, endDate } = getPeriodRange(period, settingsTimeZone);

      let groupFormat: any;
      switch (period) {
        case 'today':
          groupFormat = { $hour: { date: '$createdAt', timezone: settingsTimeZone } };
          break;
        case 'week':
          groupFormat = { $dayOfWeek: { date: '$createdAt', timezone: settingsTimeZone } };
          break;
        case 'month':
          groupFormat = { $week: { date: '$createdAt', timezone: settingsTimeZone } };
          break;
        case 'quarter':
          groupFormat = { $month: { date: '$createdAt', timezone: settingsTimeZone } };
          break;
        default:
          groupFormat = { $dayOfWeek: { date: '$createdAt', timezone: settingsTimeZone } };
      }

      // ✅ Revenue aggregation
      const revenueAgg = await this.invoiceModel.aggregate([
        { $match: { labId, createdAt: { $gte: startDate, $lte: endDate } } },
        { $group: { _id: groupFormat, revenue: { $sum: '$paidAmount' } } },
      ]);

      // ✅ Expense aggregation
      const expenseAgg = await this.expenseModel.aggregate([
        { $match: { labId, createdAt: { $gte: startDate, $lte: endDate } } },
        { $group: { _id: groupFormat, expenses: { $sum: '$amount' } } },
      ]);

      // ✅ Merge both results
      const combinedMap = new Map<string, any>();

      for (const rev of revenueAgg) {
        combinedMap.set(rev._id.toString(), { name: rev._id.toString(), revenue: rev.revenue, expenses: 0 });
      }

      for (const exp of expenseAgg) {
        if (combinedMap.has(exp._id.toString())) {
          combinedMap.get(exp._id.toString()).expenses = exp.expenses;
        } else {
          combinedMap.set(exp._id.toString(), { name: exp._id.toString(), revenue: 0, expenses: exp.expenses });
        }
      }

      // ✅ Format output names
      const formatLabel = (period: string, id: number) => {
        const labelsMap = { 1: 'Sun', 2: 'Mon', 3: 'Tue', 4: 'Wed', 5: 'Thu', 6: 'Fri', 7: 'Sat' };
        const months = { 1: 'Jan', 2: 'Feb', 3: 'Mar', 4: 'Apr', 5: 'May', 6: 'Jun', 7: 'Jul', 8: 'Aug', 9: 'Sep', 10: 'Oct', 11: 'Nov', 12: 'Dec' };

        if (period === 'week') return labelsMap[id];
        if (period === 'month') return `Week ${id}`;
        if (period === 'quarter') return months[id];
        if (period === 'today') return `${id}:00`;
        return id.toString();
      };


      const data = Array.from(combinedMap.values()).map(item => ({
        name: formatLabel(period, +item.name),
        revenue: item.revenue,
        expenses: item.expenses,
      }));


      return data;
    }
  }



import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Invoice, InvoiceDocument } from './schemas/invoice.schema';
import { PatientTest, PatientTestDocument } from '../patient-test/schemas/patient-test.schema';
import { generateInvoiceNumber } from '../common/utils/generate-invoice-number';

@Injectable()
export class InvoiceService

{
  constructor(
    @InjectModel(Invoice.name)
    private invoiceModel: Model<InvoiceDocument>,
    @InjectModel(PatientTest.name)
    private patientTestModel: Model<PatientTestDocument>
  ) {}

  async getInvoicesByLabWithFilters(labId: string, query: any) {
    const filter: any = { labId };
    const { status, startDate, endDate, search } = query;

    // 🔍 Filter by payment status (case-insensitive)
    if (status && status !== "all") {
      filter.paymentStatus = new RegExp(`^${status}$`, "i"); // ✅ corrected
    }

    // 🔍 Filter by search (invoice number or patient full name)
    if (search) {
      const regex = new RegExp(search, "i");
      filter.$or = [
        { invoiceNumber: regex },
        { "patientId.fullName": regex },
      ];
    }

    // 📅 Filter by date range (inclusive)
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999); // ✅ extend to end of day

      filter.createdAt = {
        $gte: start,
        $lte: end,
      };

      console.log("📅 Date range:", start.toISOString(), end.toISOString());
    }

    // 🔁 Fetch filtered invoices with populated patient & user info
    return this.invoiceModel
      .find(filter)
      .sort({ createdAt: -1 })
      .populate('patientId', 'fullName contactNumber')
      .populate('createdBy', 'name');
  }



    // Invoice Create
  // Invoice Create
  async createInvoice({
    patientId,
    tests,
    visitDate,
    user,
    paymentStatus,
    paymentMethod,
    bankName,
  }: {
    patientId: string;
    tests: { test: string; price: number }[];
    visitDate?: string;
    user: {
      _id: string;
      labId: string;
      labShortCode: string;
    };
    paymentStatus: string;
    paymentMethod?: string;
    bankName?: string;
  }) {
    if (!tests || tests.length === 0) {
      throw new BadRequestException('No tests provided');
    }

    const finalVisitDate = visitDate || new Date().toDateString();

    const invoiceNumber = await generateInvoiceNumber(
      user.labShortCode,
      user.labId,
      this.patientTestModel
    );

    // Insert patient test records
    const insertedTests = await this.patientTestModel.insertMany(
      tests.map((test) => ({
        lab: user.labId,
        patient: patientId,
        assignedBy: user._id,
        test: test.test,
        price: test.price,
        visitDate: finalVisitDate,
        invoiceNumber,
      }))
    );

    const testIds = insertedTests.map((t) => t._id);
    const totalAmount = insertedTests.reduce((sum, t) => sum + t.price, 0);

    const status = paymentStatus?.toLowerCase() === 'paid' ? 'paid' : 'unpaid';

    const invoice = await this.invoiceModel.create({
      invoiceNumber,
      patientId,
      testIds,
      visitDate: finalVisitDate,
      totalAmount,
      createdBy: user._id,
      status,
      paymentStatus,
      paymentMethod,
      bankName,
      labId: user.labId,
    });

    console.log("🧾 Final invoice saved with status:", paymentStatus);
    console.log('🧪 Test payloads:', tests);
    console.log('✅ Saved Invoice:', invoice);

    return {
      invoice,
      tests: insertedTests,
    };
  }

  async getTotalRevenue(labId: string, query: any): Promise<number> {
    const filter: any = {
      labId,
      paymentStatus: 'Paid',
    };

    if (query.startDate && query.endDate) {
      filter.createdAt = {
        $gte: new Date(query.startDate),
        $lte: new Date(query.endDate),
      };
    }

    const result = await this.invoiceModel.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          total: { $sum: "$totalAmount" },
        },
      },
    ]);

    return result[0]?.total || 0;
  }

  async markAsPaid(id: string, dto: { paymentMethod: string; bankName?: string }) {
    return this.invoiceModel.findByIdAndUpdate(
      id,
      {
        paymentStatus: "Paid",
        paymentMethod: dto.paymentMethod,
        bankName: dto.bankName || null,
        updatedAt: new Date(),
      },
      { new: true }
    );
  }


}
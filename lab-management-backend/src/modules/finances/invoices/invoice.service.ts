
import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Invoice, InvoiceDocument } from './schemas/invoice.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { generateInvoiceNumber } from '@shared/common/utils/generate-invoice-number';
import { Doctor, DoctorDocument } from '@modules/doctors/schemas/doctor.schema';

@Injectable()
export class InvoiceService

{
  constructor(
    @InjectModel(Invoice.name)
    private invoiceModel: Model<InvoiceDocument>,
    @InjectModel(PatientTest.name)
    private patientTestModel: Model<PatientTestDocument>,
      @InjectModel(Doctor.name) private doctorModel: Model<DoctorDocument>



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

      //console.log("📅 Date range:", start.toISOString(), end.toISOString());
    }

    // 🔁 Fetch filtered invoices with populated patient & user info
    return this.invoiceModel
      .find(filter)
      .sort({ createdAt: -1 })
      .populate('patientId', 'fullName contactNumber')
      .populate('createdBy', 'name');
  }



   async createInvoice({
     patientId,
     tests,
     visitDate,
     user,
     paymentStatus,
     paymentMethod,
     bankName,
     paidAmount, // ✅ Optional
   }: {
     patientId: string;
     tests: { test: string; testName: string; price: number, referredDoctorId?: string }[];
     visitDate?: string;
     user: {
       _id: string;
       labId: string;
       labShortCode: string;
     };
     paymentStatus: string;
     paymentMethod?: string;
     bankName?: string;
     paidAmount?: number;
   }) {
     if (!tests || tests.length === 0) {
       throw new BadRequestException("No tests provided");
     }

     const finalVisitDate = visitDate || new Date().toDateString();

     const invoiceNumber = await generateInvoiceNumber(
       user.labShortCode,
       user.labId,
       this.patientTestModel
     );

     const insertedTests = await this.patientTestModel.insertMany(
       tests.map((test) => ({
         lab: user.labId,
         patient: patientId,
         assignedBy: user._id,
         test: test.test,
         testName: test.testName,
         price: test.price,
         visitDate: finalVisitDate,
         invoiceNumber,
          referredDoctorId: test.referredDoctorId || undefined,

       }))
     );

 // ✅ After insertion, update doctor referrals
 for (const test of insertedTests) {
   if (test.referredDoctorId) {
     const doctor = await this.doctorModel.findById({ _id: test.referredDoctorId, lab: user.labId });
     if (doctor) {
       const commissionEarned = (test.price * (doctor.commission || 0)) / 100;

       await this.doctorModel.findByIdAndUpdate(test.referredDoctorId, {
         $push: {
           patients: {
             patient: test.patient,
             test: test.test,
             testName: test.testName,
             testPrice: test.price,
             visitDate: test.visitDate,
             commissionEarned,
           },
         },
       });
     }
   }
 }


     const testIds = insertedTests.map((t) => t._id);
     const totalAmount = insertedTests.reduce((sum, t) => sum + t.price, 0);

     let status: 'Unpaid' | 'Partially Paid' | 'Paid' = 'Unpaid';
     let finalPaidAmount = 0;

     if (paymentStatus === 'Paid') {
       status = 'Paid';
       finalPaidAmount = totalAmount;
     } else if (paymentStatus === 'Partially Paid') {
       if (!paidAmount || paidAmount <= 0) {
         throw new BadRequestException("Partial payment must include a valid amount.");
       }
       if (paidAmount >= totalAmount) {
         status = 'Paid';
         finalPaidAmount = totalAmount;
       } else {
         status = 'Partially Paid';
         finalPaidAmount = paidAmount;
       }
     }

     const invoice = await this.invoiceModel.create({
       invoiceNumber,
       patientId,
       testIds,
       visitDate: finalVisitDate,
       totalAmount,
       paidAmount: finalPaidAmount,
       createdBy: user._id,
       paymentStatus: status,
       paymentMethod,
       bankName,
       labId: user.labId,
     });

     console.log("🧾 Invoice Created:", {
       status,
       totalAmount,
       paidAmount: finalPaidAmount,
     });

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

  async markAsPaid(id: string, dto: {
    paidAmount: number;
    paymentMethod: string;
    bankName?: string;
    labId: string;
  }) {

    const invoice = await this.invoiceModel.findOne({ _id: id, labId: dto.labId });
    if (!invoice) throw new BadRequestException("Invoice not found");

    const { paidAmount, paymentMethod, bankName } = dto;

    // ✅ Sanity checks
    if (!paidAmount || paidAmount <= 0) {
      throw new BadRequestException("Enter a valid paid amount");
    }

    if (!paymentMethod) {
      throw new BadRequestException("Payment method is required");
    }

    const dueAmount = invoice.totalAmount - (invoice.paidAmount || 0);
    if (paidAmount > dueAmount) {
      throw new BadRequestException("Paid amount exceeds due amount");
    }

    // ✅ Calculate new values
    const newPaidAmount = (invoice.paidAmount || 0) + paidAmount;
    let newStatus: 'Unpaid' | 'Partially Paid' | 'Paid' = 'Unpaid';

    if (newPaidAmount >= invoice.totalAmount) newStatus = 'Paid';
    else newStatus = 'Partially Paid';

    // ✅ Save only if everything is valid
    try {
      invoice.paidAmount = newPaidAmount;
      invoice.paymentStatus = newStatus;
      invoice.paymentMethod = paymentMethod;
      invoice.bankName = bankName || undefined;
      await invoice.save();
      console.log("✅ Invoice Updated:", {
        id,
        newStatus: invoice.paymentStatus,
        paidAmount: invoice.paidAmount,
      });

      return invoice;
    } catch (err) {
      console.error("❌ Failed to update invoice:", err);
      throw new BadRequestException("Payment failed, please try again.");
    }
  }


  async getInvoiceById(id: string, labId: string) {
    const invoice = await this.invoiceModel.findOne({ _id: id, labId })
      .populate('patientId', 'fullName contactNumber')
      .populate('createdBy', 'name');

    if (!invoice) {
      throw new BadRequestException("Invoice not found");
    }

    return invoice;
  }


}
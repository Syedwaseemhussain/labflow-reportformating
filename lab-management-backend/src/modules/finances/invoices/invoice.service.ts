
import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Invoice, InvoiceDocument } from './schemas/invoice.schema';
import { InvoiceCounterSchema } from './schemas/invoice-counter.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { generateInvoiceNumber } from '@shared/common/utils/generate-invoice-number';
import { generateReferenceId } from '@/shared/common/utils/generate-reference-id';
import { Doctor, DoctorDocument } from '@modules/doctors/schemas/doctor.schema';
import { User, UserDocument } from '@/modules/user-management/users/schemas/user.schema';
import { Patient, PatientDocument } from '@/modules/patients/schemas/patient.schema';
import { PatientAccessService } from '@/modules/patient-access/patient-access.service';
import { LabSettings, LabSettingsSchema } from '@/modules/laboratories/lab-settings/schemas/lab-settings.schema';
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);




@Injectable()
export class InvoiceService {
  constructor(
    @InjectModel(Invoice.name)
    private invoiceModel: Model<InvoiceDocument>,

    @InjectModel(PatientTest.name)
    private patientTestModel: Model<PatientTestDocument>,

    @InjectModel(Doctor.name)
    private doctorModel: Model<DoctorDocument>,

    @InjectModel(Patient.name)
    private patientModel: Model<PatientDocument>,

    @InjectModel('InvoiceCounter')
    private invoiceCounterModel: Model<any>,

    @InjectModel(LabSettings.name)
    private labSettingsModel: Model<LabSettings>,

    private readonly patientAccessService: PatientAccessService,


  ) { }

  async getInvoicesByLabWithFilters(labId: string, query: any) {

    const labSettings = await this.labSettingsModel.findOne({
      labId: new Types.ObjectId(labId)
    });
    const labTimezone = labSettings?.timezone || "Asia/Karachi";

    const filter: any = { labId: new Types.ObjectId(labId) };

    const { status, paymentStatus, startDate, endDate, search } = query;

    const statusFilter = paymentStatus || status;
    if (statusFilter && statusFilter !== "all") {
      switch (statusFilter.toLowerCase()) {
        case "unpaid":
          filter.paymentStatus = { $in: ["Unpaid", "Partially Paid"] };
          break;
        case "paid":
          filter.paymentStatus = { $in: ["Paid", "Adjusted", "Cancelled"] };
          break;
        case "partially paid":
          filter.paymentStatus = "Partially Paid";
          break;

        default:
          filter.paymentStatus = {
            $regex: new RegExp(`^${statusFilter}$`, "i")
          };
      }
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
      const start = dayjs.utc(startDate).tz(labTimezone).startOf('day').toDate();
      const end = dayjs.utc(endDate).tz(labTimezone).endOf('day').toDate();

      filter.createdAt = {
        $gte: start,
        $lte: end,
      };
    }

    // 🔁 Fetch filtered invoices with populated patient & user info
    const result = await this.invoiceModel
      .find(filter)
      .sort({ createdAt: -1 })
      .populate('patientId', 'fullName contactNumber')
      .populate('createdBy', 'name');
    return result;
  }


  // ----------- Create Invoice ----------------
  async createInvoice({
    patientId,
    tests,
    visitDate,
    user,
    paymentStatus,
    paymentMethod,
    bankName,
    paidAmount,
    discount,
  }: {
    patientId: string;
    tests: { test: string; testName: string; price: number; referredDoctorId?: string; referredByName?: string; }[];
    visitDate?: string;
    user: { _id: string; labId: string; labShortCode: string };
    paymentStatus: string;
    paymentMethod?: string;
    bankName?: string;
    paidAmount?: number;
    discount?: number;
  }) {
    if (!tests?.length) {
      throw new BadRequestException("No tests provided");
    }

    const finalVisitDate = visitDate ? new Date(visitDate) : new Date();

    // ✅ FIX 1: Proper typing for variables
    let insertedTests: any[] = [];
    let invoice: InvoiceDocument | null = null; // Explicit type

    try {
      // ✅ STEP 1: Duplicate test prevention
      for (const test of tests) {
        const exists = await this.patientTestModel.findOne({
          lab: new Types.ObjectId(user.labId),
          patient: new Types.ObjectId(patientId),
          test: new Types.ObjectId(test.test),
          visitDate: finalVisitDate,
          status: { $in: ["pending", "in-progress"] },
        });
        if (exists) {
          throw new BadRequestException(
            `Test "${test.testName}" already exists for this patient (pending/in-progress).`
          );
        }
      }

      // ✅ STEP 2: Generate invoice numbers
      const [invoiceNumber, referenceId] = await Promise.all([
        generateInvoiceNumber(user.labShortCode, user.labId, this.invoiceCounterModel),
        generateReferenceId(user.labShortCode, user.labId, this.invoiceCounterModel),
      ]);

      // ✅ STEP 3: Prepare and insert test data
      const testData = tests.map((test) => ({
        lab: new Types.ObjectId(user.labId),
        patient: new Types.ObjectId(patientId),
        assignedBy: new Types.ObjectId(user._id),
        test: new Types.ObjectId(test.test),
        testName: test.testName,
        price: test.price,
        visitDate: finalVisitDate,
        invoiceNumber,
        referredDoctorId: test.referredDoctorId ? new Types.ObjectId(test.referredDoctorId) : undefined,
        referredByName: test.referredByName || "",
        status: "pending" as const,
      }));

      insertedTests = await this.patientTestModel.insertMany(testData, { ordered: false });

      // ✅ STEP 4: Calculate totals
      const testIds = insertedTests.map((t) => t._id);
      const subtotal = insertedTests.reduce((sum, t) => sum + t.price, 0);
      const discountAmount =
        typeof discount === "number" && discount > 0
          ? Math.round(subtotal * (discount / 100))
          : 0;
      const totalAmount = subtotal - discountAmount;

      // ✅ STEP 5: Payment status logic
      let status: "Unpaid" | "Partially Paid" | "Paid" = "Unpaid";
      let finalPaidAmount = 0;

      if (paymentStatus === "Paid") {
        status = "Paid";
        finalPaidAmount = totalAmount;
      } else if (paymentStatus === "Partially Paid") {
        if (!paidAmount || paidAmount <= 0) {
          throw new BadRequestException("Partial payment must include a valid amount.");
        }
        finalPaidAmount = Math.min(paidAmount, totalAmount);
        status = finalPaidAmount >= totalAmount ? "Paid" : "Partially Paid";
      }

      // ✅ FIX 2: Proper invoice creation with type assertion
      invoice = new this.invoiceModel({
        invoiceNumber,
        referenceId,
        patientId: new Types.ObjectId(patientId),
        testIds: testIds.map((tid) => new Types.ObjectId(tid)),
        visitDate: finalVisitDate,
        subtotal,
        discount: discount || 0,
        totalAmount,
        paidAmount: finalPaidAmount,
        createdBy: new Types.ObjectId(user._id),
        paymentStatus: status,
        paymentMethod,
        bankName,
        labId: new Types.ObjectId(user.labId),
      }) as InvoiceDocument; // ✅ Type assertion

      await invoice.save();

      // ✅ STEP 6: Update doctor commissions (non-critical)
      try {
        for (const test of insertedTests) {
          if (test.referredDoctorId) {
            const doctor = await this.doctorModel.findOne({
              _id: new Types.ObjectId(test.referredDoctorId),
              labId: new Types.ObjectId(user.labId),
            });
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
      } catch (commissionError) {
        console.error("Doctor commission update failed:", commissionError);
      }

      // ✅ STEP 7: Generate access pin (non-critical)
      try {
        // ✅ FIX 3: Null check before using invoice
        if (invoice) {
          await this.patientAccessService.generateAccessPin(
            patientId,
            user.labId,
            invoice.id.toString()
          );
        }
      } catch (pinError) {
        console.error("Access pin generation failed:", pinError);
      }

      return { invoice, tests: insertedTests };
    } catch (error: any) {
      console.error("Invoice creation failed, rolling back:", error);

      // ✅ FIX 4: Proper null checks in rollback
      // Rollback tests if inserted
      if (insertedTests.length > 0) {
        const testIds = insertedTests.map((t) => t._id);
        await this.patientTestModel
          .deleteMany({ _id: { $in: testIds } })
          .catch((rollbackError) =>
            console.error("Rollback failed for tests:", rollbackError)
          );
      }

      // Rollback invoice if created
      if (invoice && '_id' in invoice) {
        await this.invoiceModel
          .deleteOne({ _id: invoice._id })
          .catch((rollbackError) =>
            console.error("Rollback failed for invoice:", rollbackError)
          );
      }

      // Handle duplicate key error
      if (error?.code === 11000) {
        throw new BadRequestException(
          "Pending Report! Please wait for previous report. Patient already registered for this test."
        );
      }

      throw error;
    }
  }


  //--------------------------------------Update Invoice----------------------------


  async updateInvoice(
    invoiceId: string,
    data: {
      patientId: string;
      tests: { test: string; testName: string; price: number; referredDoctorId?: string, referredByName?: string; }[];
      discount?: number;
      paymentStatus?: string;
      paymentMethod?: string;
      bankName?: string;
      paidAmount?: number;
    },
    user: { _id: string; labId: string; labShortCode: string }
  ) {
    // 1. Fetch the invoice for the lab & patient
    const invoice = await this.invoiceModel.findOne({
      _id: new Types.ObjectId(invoiceId),
      labId: new Types.ObjectId(user.labId),
    });
    if (!invoice) throw new BadRequestException('Invoice not found');

    // 2. Sync PatientTests: For each sent test, ensure a PatientTest exists (or create it)
    const syncedTestIds: Types.ObjectId[] = [];
    for (const test of data.tests) {
      let patientTest = await this.patientTestModel.findOne({
        lab: new Types.ObjectId(user.labId),
        patient: new Types.ObjectId(data.patientId),
        test: new Types.ObjectId(test.test),
        visitDate: invoice.visitDate, // Always use current invoice's visitDate
      });

      // If not found, create a new PatientTest
      if (!patientTest) {
        patientTest = await this.patientTestModel.create({
          lab: new Types.ObjectId(user.labId),
          patient: new Types.ObjectId(data.patientId),
          assignedBy: new Types.ObjectId(user._id),
          test: new Types.ObjectId(test.test),
          testName: test.testName,
          price: test.price,
          visitDate: invoice.visitDate,
          invoiceNumber: invoice.invoiceNumber,
          referredDoctorId: test.referredDoctorId ? new Types.ObjectId(test.referredDoctorId) : undefined,
          referredByName: test.referredByName || "",
        });
      }
      syncedTestIds.push(patientTest._id);
    }

    // 3. Remove any PatientTests that are no longer part of this invoice
    const prevTestIds = (invoice.testIds as Types.ObjectId[]).map((t) => t.toString());
    const newTestIdStrings = syncedTestIds.map((t) => t.toString());
    const toRemove = prevTestIds.filter((id) => !newTestIdStrings.includes(id));
    if (toRemove.length > 0) {
      await this.patientTestModel.deleteMany({
        _id: { $in: toRemove.map((id) => new Types.ObjectId(id)) },
        patient: new Types.ObjectId(data.patientId),
        lab: new Types.ObjectId(user.labId),
        visitDate: invoice.visitDate,
      });
    }

    // 4. Fetch all current PatientTests for the invoice for correct calculation
    const currentPatientTests = await this.patientTestModel.find({
      _id: { $in: syncedTestIds },
    });

    // 5. Calculate amounts
    const subtotal = currentPatientTests.reduce((sum, t) => sum + (t.price || 0), 0);
    const discount = typeof data.discount === 'number' && data.discount > 0 ? data.discount : 0;
    const discountAmount = Math.round(subtotal * (discount / 100));
    const totalAmount = subtotal - discountAmount;

    // 6. Payment & status logic
    let status: 'Unpaid' | 'Partially Paid' | 'Paid' = 'Unpaid';
    let finalPaidAmount = 0;
    if (data.paymentStatus === 'Paid') {
      status = 'Paid';
      finalPaidAmount = totalAmount;
    } else if (data.paymentStatus === 'Partially Paid') {
      if (!data.paidAmount || data.paidAmount <= 0) throw new BadRequestException("Partial payment must include a valid amount.");
      if (data.paidAmount >= totalAmount) {
        status = 'Paid';
        finalPaidAmount = totalAmount;
      } else {
        status = 'Partially Paid';
        finalPaidAmount = data.paidAmount;
      }
    }

    // 7. Update invoice document
    invoice.testIds = syncedTestIds;
    invoice.subtotal = subtotal;
    invoice.discount = discount;
    invoice.totalAmount = totalAmount;
    invoice.paidAmount = finalPaidAmount;
    invoice.paymentStatus = status;
    invoice.paymentMethod = data.paymentMethod;
    invoice.bankName = data.bankName;
    await invoice.save();

    // 8. Return updated invoice and synced tests
    return {
      invoice,
      tests: currentPatientTests,
    };
  }



  //------------------------------Get Invoice-------------------

  async getTotalRevenue(labId: string, query: any): Promise<number> {
    const labSettings = await this.labSettingsModel.findOne({
      labId: new Types.ObjectId(labId)
    });
    const labTimezone = labSettings?.timezone || "Asia/Karachi";
    
    const filter: any = {
      labId: new Types.ObjectId(labId),
      paymentStatus: 'Paid',
    };

    if (query.startDate && query.endDate) {
      const start = dayjs(query.startDate).tz(labTimezone).startOf('day').toDate();
      const end = dayjs(query.endDate).tz(labTimezone).endOf('day').toDate();

      filter.createdAt = {
        $gte: start,
        $lte: end,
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

    const invoice = await this.invoiceModel.findOne({ _id: new Types.ObjectId(id), labId: new Types.ObjectId(dto.labId) });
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
      /*console.log("✅ Invoice Updated:", {
        id,
        newStatus: invoice.paymentStatus,
        paidAmount: invoice.paidAmount,
      });*/

      return invoice;
    } catch (err) {
      //console.error("❌ Failed to update invoice:", err);
      throw new BadRequestException("Payment failed, please try again.");
    }
  }


  async getInvoiceById(id: string, labId: string) {
    const invoice = await this.invoiceModel.findOne({ _id: new Types.ObjectId(id), labId: new Types.ObjectId(labId) })
      .populate('patientId', 'fullName contactNumber')
      .populate('createdBy', 'name');

    if (!invoice) {
      throw new BadRequestException("Invoice not found");
    }

    return invoice;
  }


}
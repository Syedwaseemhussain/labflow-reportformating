
import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model, Types } from 'mongoose';
import { Invoice, InvoiceDocument } from './schemas/invoice.schema';
import { InvoiceCounterSchema } from './schemas/invoice-counter.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { generateInvoiceNumber } from '@shared/common/utils/generate-invoice-number';
import { generateReferenceId } from '@/shared/common/utils/generate-reference-id';
import { Doctor, DoctorDocument } from '@/modules/panel_doctors/schemas/doctor.schema';
import { User, UserDocument } from '@/modules/user-management/users/schemas/user.schema';
import { Patient, PatientDocument } from '@/modules/patients/schemas/patient.schema';
import { LabTest, LabTestDocument } from '@/modules/laboratories/lab-tests/schemas/lab-test.schema';
import { PatientAccessService } from '@/modules/patient-access/patient-access.service';
import { LabSettings, LabSettingsSchema } from '@/modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { HealthPackage, HealthPackageDocument, HealthPackageSchema } from '@/modules/laboratories/lab-tests/schemas/health-package.schema';
import { DoctorCommission, DoctorCommissionDocument } from '@/modules/panel_doctors/schemas/doctor-commission.schema';
import { ExpenseService } from '../expense/expense.service';
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { GetInvoicesDto } from './dto/get-invoices.dto';
dayjs.extend(utc);
dayjs.extend(timezone);




@Injectable()
export class InvoiceService {
  private readonly logger = new Logger(InvoiceService.name);

  constructor(
    @InjectModel(Invoice.name)
    private invoiceModel: Model<InvoiceDocument>,

    @InjectModel(PatientTest.name)
    private patientTestModel: Model<PatientTestDocument>,

    @InjectModel(LabTest.name)
    private labTestModel: Model<LabTestDocument>,

    @InjectModel(Doctor.name)
    private doctorModel: Model<DoctorDocument>,

    @InjectModel(DoctorCommission.name)
    private doctorCommissionModel: Model<DoctorCommissionDocument>,


    @InjectModel(Patient.name)
    private patientModel: Model<PatientDocument>,

    @InjectModel('InvoiceCounter')
    private invoiceCounterModel: Model<any>,

    @InjectModel(LabSettings.name)
    private labSettingsModel: Model<LabSettings>,

    @InjectModel(HealthPackage.name)
    private healthPackageModel: Model<HealthPackageDocument>,

    private readonly patientAccessService: PatientAccessService,

    private readonly expenseService: ExpenseService,

  ) { }

  // 🔹 Normalize patient with computed age
  private normalizePatient(patient: any) {
    if (!patient) return patient;

    const obj = patient.toObject ? patient.toObject() : patient;

    let age = "N/A";

    if (obj.dateOfBirth) {
      age = `${dayjs().diff(dayjs(obj.dateOfBirth), "year")} yrs`;
    } else if (obj.birthYear) {
      age = `${dayjs().year() - obj.birthYear} yrs`;
    }

    return {
      ...obj,
      age,
    };
  }
  // Display invoices in finance section
  async getInvoicesByLabWithFilters(
    labId: string,
    query: GetInvoicesDto
  ) {

    const LIMIT = Math.min(Number(query.limit) || 10, 100);
    const { cursor, status, paymentStatus, startDate, endDate, search } = query;

    const labObjectId = new Types.ObjectId(labId);

    const labSettings = await this.labSettingsModel.findOne({ labId: labObjectId });
    const labTimezone = labSettings?.timezone || "Asia/Karachi";

    const filter: any = { labId: labObjectId };

    // -------------------------------
    // Cursor Pagination
    // -------------------------------
    if (cursor) {
      try {
        const decoded = Buffer.from(cursor, "base64").toString("utf8");
        filter._id = { $lt: new Types.ObjectId(decoded) };
      } catch {
        throw new BadRequestException("Invalid cursor");
      }
    }

    // -------------------------------
    // Payment Status Filter
    // -------------------------------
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
            $regex: new RegExp(`^${statusFilter}$`, "i"),
          };
      }
    }

    // -------------------------------
    // Date Filter
    // -------------------------------
    if (startDate && endDate) {

      const start = dayjs.utc(startDate)
        .tz(labTimezone)
        .startOf("day")
        .toDate();

      const end = dayjs.utc(endDate)
        .tz(labTimezone)
        .endOf("day")
        .toDate();

      filter.createdAt = { $gte: start, $lte: end };
    }

    // -------------------------------
    // Search Handling
    // -------------------------------
    if (search && search.trim().length > 1) {

      const safeSearch = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const regex = new RegExp(safeSearch, "i");

      const isInvoiceNumber = /^[A-Za-z]{2,}-\d+$/.test(search.trim());

      if (isInvoiceNumber) {

        // Fast index-friendly prefix match
        filter.invoiceNumber = {
          $regex: `^${safeSearch}`,
          $options: "i",
        };

      } else {

        // Patient lookup (limited)
        const patients = await this.patientModel
          .find(
            {
              labId: labObjectId,
              fullName: { $regex: regex },
            },
            { _id: 1 }
          )
          .limit(50)
          .lean();

        const patientIds = patients.map((p) => p._id);

        if (patientIds.length === 0) {
          return {
            data: [],
            pagination: {
              hasMore: false,
              nextCursor: null,
              limit: LIMIT,
            },
          };
        }

        filter.patientId = { $in: patientIds };
      }
    }

    // -------------------------------
    // Query invoices
    // -------------------------------
    const invoices = await this.invoiceModel
      .find(filter)
      .sort({ _id: -1 })
      .limit(LIMIT + 1)
      .populate({
        path: "patientId",
        select:
          "fullName patientId gender contactNumber dateOfBirth dobPrecision birthYear patientType",
      })
      .populate("createdBy", "name")
      .lean();

    // -------------------------------
    // Pagination calculation
    // -------------------------------
    const hasMore = invoices.length > LIMIT;

    const data = hasMore ? invoices.slice(0, LIMIT) : invoices;

    const nextCursor =
      hasMore && data.length
        ? Buffer.from(data[data.length - 1]._id.toString()).toString("base64")
        : null;

    // -------------------------------
    // Normalize patient
    // -------------------------------
    const normalized = data.map((inv: any) => ({
      ...inv,
      patientId: inv.patientId
        ? this.normalizePatient(inv.patientId)
        : null,
    }));

    return {
      data: normalized,
      pagination: {
        hasMore,
        nextCursor,
        limit: LIMIT,
      },
    };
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
    discountType,
    discount,
    fixedDiscount,
    sampleCollectionType,
  }: {
    patientId: string;
    tests: { test: string; testName: string; price: number; referredDoctorId?: string; referredByName?: string; }[];
    visitDate?: string;
    user: { _id: string; labId: string; labShortCode: string };
    paymentStatus: string;
    paymentMethod?: string;
    bankName?: string;
    paidAmount?: number;
    discountType?: 'percentage' | 'fixed';
    discount?: number;        // percentage
    fixedDiscount?: number;   // fixed Rs
    sampleCollectionType?: "lab" | "outside" | "home";

  }) {

    const session = await this.invoiceModel.db.startSession();
    session.startTransaction();

    try {
      const patient = await this.patientModel.findOne({
        _id: new Types.ObjectId(patientId),
        labId: new Types.ObjectId(user.labId),
      }).session(session);

      if (!patient) {
        throw new BadRequestException("Invalid patient for this lab");
      }

      if (!tests?.length) {
        throw new BadRequestException("No tests provided");
      }

      const finalVisitDate = visitDate ? new Date(visitDate) : new Date();

      // ✅ FIX 1: Proper typing for variables
      let insertedTests: any[] = [];
      let invoice: InvoiceDocument | null = null; // Explicit type

      // ✅ STEP 1: Duplicate test prevention
      const testIdsForCheck = tests.map(t => new Types.ObjectId(t.test));
      const existingTests = await this.patientTestModel.find({
        lab: new Types.ObjectId(user.labId),
        patient: new Types.ObjectId(patientId),
        test: { $in: testIdsForCheck },
        visitDate: finalVisitDate,
        status: { $in: ["pending", "in-progress"] },
        sampleCollectionType: sampleCollectionType || "lab",
      }).session(session);

      if (existingTests.length > 0) {
        const names = existingTests.map(t => t.testName).join(', ');
        throw new BadRequestException(`Tests already assigned: ${names}`);
      }

      // ✅ STEP 2: Generate invoice numbers
      const [invoiceNumber, referenceId] = await Promise.all([
        generateInvoiceNumber(user.labShortCode, new Types.ObjectId(user.labId), this.invoiceCounterModel),
        generateReferenceId(user.labShortCode, new Types.ObjectId(user.labId), this.invoiceCounterModel),
      ]);

      // 🔹 Fetch lab test configs (price + timeRequired)
      const labTestIds = tests.map(t => new Types.ObjectId(t.test));

      const labTests = await this.labTestModel.find({
        _id: { $in: labTestIds },
        labId: new Types.ObjectId(user.labId),
      }).select('_id timeRequired').lean();

      const labTestMap = new Map(
        labTests.map(t => [t._id.toString(), t])
      );

      // Referal Doctor Detail Fetch
      const uniqueDoctorIds = [...new Set(
        tests
          .filter(t => t.referredDoctorId)
          .map(t => t.referredDoctorId!)
      )];

      const doctors = await this.doctorModel.find({
        _id: { $in: uniqueDoctorIds.map(id => new Types.ObjectId(id)) },
        labId: new Types.ObjectId(user.labId),
      }).select('doctorName').lean();

      const doctorMap = new Map(doctors.map(d => [d._id.toString(), d]));

      // ✅ STEP 3: Prepare and insert test data
      const testData = await Promise.all(
        tests.map(async (test) => {
          let snapshotDoctorName: string | null = null;
          let doctorObjectId: Types.ObjectId | undefined;

          if (test.referredDoctorId) {
            const doctor = doctorMap.get(test.referredDoctorId);
            doctorObjectId = new Types.ObjectId(test.referredDoctorId);
            snapshotDoctorName = doctor?.doctorName?.trim() || null;
          }
          else if (test.referredByName) {
            snapshotDoctorName = test.referredByName.trim();
          }
          const labTest = labTestMap.get(test.test.toString());

          return {
            lab: new Types.ObjectId(user.labId),
            patient: new Types.ObjectId(patientId),
            assignedBy: new Types.ObjectId(user._id),
            test: new Types.ObjectId(test.test),
            testName: test.testName,
            timeRequired: labTest?.timeRequired,
            price: test.price,
            visitDate: finalVisitDate,
            invoiceNumber,
            referredDoctorId: doctorObjectId,
            referredByName: snapshotDoctorName,
            sampleCollectionType: sampleCollectionType || "lab",
            status: "pending" as const,
          };
        }));

      insertedTests = await this.patientTestModel.insertMany(testData, { session, ordered: true });

      // ✅ STEP 4: Calculate totals
      const testIds = insertedTests.map((t) => t._id);
      const subtotal = insertedTests.reduce((sum, t) => sum + t.price, 0);
      const finalDiscountType = discountType || 'percentage';
      const pct = Number(discount || 0);
      const fixed = Number(fixedDiscount || 0);

      let discountAmount = 0;
      let finalDiscount = 0;
      let finalFixedDiscount = 0;

      if (finalDiscountType === 'percentage') {
        const safePct = Math.min(Math.max(pct, 0), 100);
        discountAmount = Math.round(subtotal * (safePct / 100));
        finalDiscount = safePct;
        finalFixedDiscount = 0;
      }

      if (finalDiscountType === 'fixed') {
        const safeFixed = Math.min(Math.max(fixed, 0), subtotal);
        discountAmount = safeFixed;
        finalDiscount = 0;
        finalFixedDiscount = safeFixed;
      }

      const totalAmount = Math.max(subtotal - discountAmount, 0);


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

      // ✅ STEP 6: Proper invoice creation with type assertion
      invoice = new this.invoiceModel({
        invoiceNumber,
        referenceId,
        patientId: new Types.ObjectId(patientId),
        testIds: testIds.map((tid) => new Types.ObjectId(tid)),
        visitDate: finalVisitDate,
        subtotal,
        discountType: finalDiscountType,
        discount: finalDiscount,             // % OR 0
        fixedDiscount: finalFixedDiscount,   // fixed OR 0
        discountAmount,                      // ✅
        totalAmount,
        paidAmount: finalPaidAmount,
        createdBy: new Types.ObjectId(user._id),
        paymentStatus: status,
        paymentMethod,
        bankName,
        labId: new Types.ObjectId(user.labId),
      }) as InvoiceDocument; // ✅ Type assertion

      await invoice.save({ session });

      // ✅ STEP 7: Update doctor commissions (CRITICAL - FINANCIAL)
      await Promise.all(insertedTests.map(async (test) => {
        if (test.referredDoctorId) {
          await this.updateDoctorCommission(test, user.labId, session);
        }
      }));


      // ✅ STEP 8: Generate access pin (non-critical)
      try {
        if (invoice) {
          await this.patientAccessService.generateAccessPin(
            patientId,
            user.labId,
            invoice.id.toString(),
          );
        }
      } catch (pinError) {
        this.logger.warn('Access pin generation failed', pinError.stack);
      }


      // ✅ COMMIT TRANSACTION
      await session.commitTransaction();

      return { invoice, tests: insertedTests };
    } catch (error: any) {
      await session.abortTransaction();
      this.logger.error('Invoice creation failed, rolling back', error.stack);

      // Handle duplicate key error
      if (error?.code === 11000) {
        throw new BadRequestException(
          "Pending Report! Please wait for previous report. Patient already registered for this test."
        );
      }

      throw error;
    } finally {
      session.endSession();
    }
  }

  //--------------------------------------Update Invoice----------------------------

  async updateInvoice(
    invoiceId: string,
    data: {
      patientId: string;
      tests: {
        test: string; patientTestId?: string; testName: string; price: number;
        referredDoctorId?: string, referredByName?: string;
      }[];
      discountType?: 'percentage' | 'fixed';
      discount?: number;
      fixedDiscount?: number;
      paymentStatus?: string;
      paymentMethod?: string;
      bankName?: string;
      paidAmount?: number;
      sampleCollectionType?: "lab" | "outside" | "home";
    },
    user: { _id: string; labId: string; labShortCode: string }
  ) {

    const session = await this.invoiceModel.db.startSession();
    session.startTransaction();
    try {
      const invoice = await this.invoiceModel.findOne({
        _id: new Types.ObjectId(invoiceId),
        labId: new Types.ObjectId(user.labId),
      }).session(session);

      if (!invoice) throw new BadRequestException('Invoice not found');

      if (data.patientId.toString() !== invoice.patientId.toString()) {
        const patient = await this.patientModel.findOne({
          _id: new Types.ObjectId(data.patientId),
          labId: new Types.ObjectId(user.labId),
        }).session(session);

        if (!patient) {
          throw new BadRequestException("Invalid patient for this lab");
        }
      }

      let syncedTestIds: Types.ObjectId[] = [];
      let testsWithCommissionUpdates: any[] = [];


      // ✅ STEP 1: Pre-fetch existing tests
      const testIdsForCheck = data.tests.map(t => new Types.ObjectId(t.test));
      const existingTests = await this.patientTestModel.find({
        lab: new Types.ObjectId(user.labId),
        patient: new Types.ObjectId(data.patientId),
        test: { $in: testIdsForCheck },
        _id: { $nin: invoice.testIds }, // ✅ exclude own tests
        visitDate: invoice.visitDate,
      }).session(session);

      const originalInvoiceTests = await this.patientTestModel.find({
        _id: { $in: invoice.testIds }
      }).session(session);


      // ✅ FIX: Properly type the testOperations array
      const testOperations: any[] = []; // ✅ Type as any[] to avoid TypeScript issues
      syncedTestIds = [];

      const conflictTestTypeIds = new Set(
        existingTests.map(t => t.test.toString())
      );

      // 🔹 Fetch lab test configs (timeRequired)
      const labTestIds = data.tests.map(t => new Types.ObjectId(t.test));

      const labTests = await this.labTestModel.find({
        _id: { $in: labTestIds },
        labId: new Types.ObjectId(user.labId),
      })
        .select('_id timeRequired')
        .lean();

      const labTestMap = new Map(
        labTests.map(t => [t._id.toString(), t])
      );

      // Map by patientTestId
      const invoiceTestById = new Map(
        originalInvoiceTests.map(t => [t._id.toString(), t])
      );

      // Map by test type (CBC, LFT etc.)
      const invoiceTestByTestId = new Map(
        originalInvoiceTests.map(t => [t.test.toString(), t])
      );

      // Referal Dr details
      const uniqueDoctorIds = [...new Set(
        data.tests
          .filter(t => t.referredDoctorId)
          .map(t => t.referredDoctorId!)
      )];

      const doctors = await this.doctorModel.find({
        _id: { $in: uniqueDoctorIds.map(id => new Types.ObjectId(id)) },
        labId: new Types.ObjectId(user.labId),
      }).select('doctorName').lean();

      const doctorMap = new Map(doctors.map(d => [d._id.toString(), d]));


      for (const test of data.tests) {

        if (conflictTestTypeIds.has(test.test)) {
          throw new BadRequestException(
            `Test "${test.testName}" already assigned in another invoice for this patient on this date`
          );
        }

        // Referal Doctor
        let snapshotDoctorName: string | null = null;
        let doctorObjectId: Types.ObjectId | undefined;

        if (test.referredDoctorId) {
          const doctor = doctorMap.get(test.referredDoctorId);
          doctorObjectId = new Types.ObjectId(test.referredDoctorId);
          snapshotDoctorName = doctor?.doctorName?.trim() || null;
        }
        else if (test.referredByName) {
          snapshotDoctorName = test.referredByName.trim();
        }
        //checking already in invoice
        let existingTest: any = null;
        // 1️⃣ Agar patientTestId payload me hai → direct map se le lo
        if (test.patientTestId) {
          existingTest = invoiceTestById.get(test.patientTestId.toString()) || null;
        }

        // 2️⃣ Agar patientTestId nahi aaya → same test type se match karo
        if (!existingTest) {
          existingTest = invoiceTestByTestId.get(test.test.toString()) || null;
        }

        if (existingTest) {
          // ✅ UPDATE existing test
          const oldPrice = existingTest.price;
          const oldDoctorId = existingTest.referredDoctorId?.toString();
          const labTest = labTestMap.get(test.test.toString());

          // Comission Dr Update
          const oldName = (existingTest.referredByName || "").trim();
          const newName = (snapshotDoctorName || "").trim();
          const needsCommissionUpdate =
            oldPrice !== test.price ||
            oldDoctorId !== (doctorObjectId?.toString() || undefined) ||
            oldName !== newName;

          if (needsCommissionUpdate) {
            testsWithCommissionUpdates.push({
              existingTest: { ...existingTest.toObject() },
              newData: {
                ...test,
                referredDoctorId: doctorObjectId?.toString(),
                referredByName: snapshotDoctorName || "",
              },
              operation: 'update'
            });
          }


          // ✅ FIX: Proper update operation
          testOperations.push({
            updateOne: {
              filter: { _id: existingTest._id },
              update: {
                $set: {
                  testName: test.testName,
                  price: test.price,
                  timeRequired: labTest?.timeRequired,
                  referredDoctorId: doctorObjectId,
                  referredByName: snapshotDoctorName,
                  sampleCollectionType: data.sampleCollectionType || existingTest.sampleCollectionType,
                }
              }
            }
          });

          syncedTestIds.push(existingTest._id);
        } else {
          // ✅ CREATE new test
          const newTestId = new Types.ObjectId();
          const labTest = labTestMap.get(test.test.toString());
          const newTestData = {
            _id: newTestId,
            lab: new Types.ObjectId(user.labId),
            patient: new Types.ObjectId(data.patientId),
            assignedBy: new Types.ObjectId(user._id),
            test: new Types.ObjectId(test.test),
            testName: test.testName,
            timeRequired: labTest?.timeRequired,
            price: test.price,
            visitDate: invoice.visitDate,
            invoiceNumber: invoice.invoiceNumber,
            sampleCollectionType: data.sampleCollectionType || "lab",
            referredDoctorId: doctorObjectId,
            referredByName: snapshotDoctorName,
            status: "pending" as const,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          // ✅ FIX: Proper insert operation
          testOperations.push({
            insertOne: { document: newTestData }
          });
          syncedTestIds.push(newTestId);

          if (test.referredDoctorId) {
            testsWithCommissionUpdates.push({
              testId: newTestId,
              newData: {
                ...test,
                referredDoctorId: doctorObjectId?.toString(),
                referredByName: snapshotDoctorName || "",
              },
              operation: 'create'
            });
          }
        }
      }



      // ✅ STEP 3: Execute all test operations (atomic)
      if (testOperations.length > 0) {
        await this.patientTestModel.bulkWrite(testOperations, { session, ordered: true });
      }

      // ✅ STEP 4: Handle commission updates (CRITICAL - NO SILENT CATCH)
      for (const commissionUpdate of testsWithCommissionUpdates) {
        if (commissionUpdate.operation === 'update') {
          // ✅ Revert old commission first
          if (commissionUpdate.existingTest.referredDoctorId) {
            await this.revertDoctorCommission(commissionUpdate.existingTest, user.labId, session);
          }

          // ✅ Apply new commission
          if (commissionUpdate.newData.referredDoctorId) {
            const updatedTest = await this.patientTestModel.findById(commissionUpdate.existingTest._id).session(session);
            if (updatedTest) {
              await this.updateDoctorCommission(updatedTest, user.labId, session);
            }
          }
        } else if (commissionUpdate.operation === 'create') {
          // ✅ Apply commission for new test
          const newTest = await this.patientTestModel.findById(commissionUpdate.testId).session(session);
          if (newTest && commissionUpdate.newData.referredDoctorId) {
            await this.updateDoctorCommission(newTest, user.labId, session);
          }
        }
      }

      // ✅ STEP 5: Remove tests that are no longer needed
      const prevTestIds = (invoice.testIds as Types.ObjectId[]).map((t) => t.toString());
      const newTestIdStrings = syncedTestIds.map((t) => t.toString());
      const toRemove = prevTestIds.filter((id) => !newTestIdStrings.includes(id));

      if (toRemove.length > 0) {
        const testsToRemove = await this.patientTestModel.find({
          _id: { $in: toRemove.map((id) => new Types.ObjectId(id)) },
          status: { $in: ["pending", "in-progress"] }
        }).session(session);

        if (testsToRemove.length !== toRemove.length) {
          throw new BadRequestException("Cannot remove completed tests");
        }

        // ✅ Revert commissions and track for rollback
        for (const test of testsToRemove) {
          if (test.referredDoctorId) {
            await this.revertDoctorCommission(test, user.labId, session);
          }
        }

        await this.patientTestModel.deleteMany({
          _id: { $in: toRemove.map((id) => new Types.ObjectId(id)) }
        }, { session });
      }


      // ✅ STEP 6: Calculate amounts
      const currentPatientTests = await this.patientTestModel.find({
        _id: { $in: syncedTestIds },
      }).session(session);

      const subtotal = currentPatientTests.reduce((sum, t) => sum + (t.price || 0), 0);
      const finalDiscountType = data.discountType || 'percentage';
      const pct = Number(data.discount || 0);
      const fixed = Number(data.fixedDiscount || 0);

      let discountAmount = 0;
      let finalDiscount = 0;
      let finalFixedDiscount = 0;

      if (finalDiscountType === 'percentage') {
        const safePct = Math.min(Math.max(pct, 0), 100);
        discountAmount = Math.round(subtotal * (safePct / 100));
        finalDiscount = safePct;
        finalFixedDiscount = 0;
      }

      if (finalDiscountType === 'fixed') {
        const safeFixed = Math.min(Math.max(fixed, 0), subtotal);
        discountAmount = safeFixed;
        finalDiscount = 0;
        finalFixedDiscount = safeFixed;
      }

      const totalAmount = Math.max(subtotal - discountAmount, 0);


      // ✅ STEP 7: Payment & status logic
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

      // ✅ STEP 8: Update invoice
      invoice.testIds = syncedTestIds;
      invoice.subtotal = subtotal;
      invoice.discountType = finalDiscountType;
      invoice.discount = finalDiscount;           // % OR 0
      invoice.fixedDiscount = finalFixedDiscount; // fixed OR 0
      invoice.discountAmount = discountAmount;    // ✅
      invoice.totalAmount = totalAmount;

      invoice.paidAmount = finalPaidAmount;
      invoice.paymentStatus = status;
      invoice.paymentMethod = data.paymentMethod;
      invoice.bankName = data.bankName;
      await invoice.save({ session });

      // ✅ COMMIT TRANSACTION
      await session.commitTransaction();

      return {
        invoice,
        tests: currentPatientTests,
      };

    } catch (error: any) {
      await session.abortTransaction();
      if (error?.code === 11000 || error?.name === 'MongoBulkWriteError') {
        const dupTest = error?.writeErrors?.[0]?.err?.op?.testName;
        throw new BadRequestException(
          dupTest
            ? `Test already assigned: ${dupTest}`
            : 'Duplicate test detected. Please refresh and try again.'
        );
      }
      this.logger.error('Invoice update failed', error.stack);
      throw error;
    } finally {
      session.endSession();
    }
  }

  // ✅ Helper functions for doctor commissions
  // Replace the old commission code with new schema
  private async updateDoctorCommission(test: any, labId: string, session?: ClientSession) {
    if (!test.referredDoctorId) return;

    const doctor = await this.doctorModel.findOne({
      _id: new Types.ObjectId(test.referredDoctorId),
      labId: new Types.ObjectId(labId),
    }).session(session || null);

    if (!doctor) return;

    const patient = await this.patientModel
      .findById(test.patient)
      .session(session || null);

    if (!patient) {
      throw new BadRequestException("Patient not found for commission record");
    }

    const commissionPct = Number(doctor.commission || 0);
    const newAmount = Math.round((Number(test.price) * commissionPct) / 100);

    // Check if commission record already exists
    const existingCommission = await this.doctorCommissionModel.findOne({
      labId: new Types.ObjectId(labId),
      doctorId: doctor._id,
      testId: test._id,
    }).session(session || null);

    const oldAmount = existingCommission?.commissionAmount || 0;
    const amountDiff = newAmount - oldAmount;
    const isNewRecord = !existingCommission;


    // ✅ NEW SCHEMA - DoctorCommission collection
    await this.doctorCommissionModel.updateOne(
      {
        labId: new Types.ObjectId(labId),
        doctorId: doctor._id,
        testId: test._id,
      },
      {
        $set: {
          labId: new Types.ObjectId(labId),
          patientId: test.patient,
          patientName: patient.fullName,
          testName: test.testName,
          price: test.price,
          commissionAmount: newAmount,
          commissionPercentage: commissionPct,
          date: test.visitDate || new Date(),
          status: 'earned'
        },
      },
      { upsert: true, session }
    );

    // ✅ Only increment by the DIFF (not full amount every time)
    if (amountDiff !== 0 || isNewRecord) {
      await this.doctorModel.updateOne(
        { _id: doctor._id },
        {
          $inc: {
            totalCommissionEarned: amountDiff,
            totalReferrals: isNewRecord ? 1 : 0, // Only count new referrals
          },
        },
        { session }
      );
    }
  }


  private async revertDoctorCommission(
    test: any,
    labId: string,
    session?: ClientSession
  ) {
    if (!test.referredDoctorId) return;

    const commission = await this.doctorCommissionModel
      .findOne({
        doctorId: new Types.ObjectId(test.referredDoctorId),
        labId: new Types.ObjectId(labId),
        testId: test._id,
      })
      .session(session || null);

    if (!commission) return;

    await this.doctorCommissionModel.deleteOne(
      { _id: commission._id },
      { session }
    );

    await this.doctorModel.updateOne(
      { _id: commission.doctorId },
      {
        $inc: {
          totalCommissionEarned: -commission.commissionAmount,
          totalReferrals: -1,
        },
      },
      { session }
    );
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

      return invoice;
    } catch (err) {
      this.logger.error('Failed to update invoice payment', err.stack);
      throw new BadRequestException("Payment failed, please try again.");
    }
  }


  async getInvoiceById(id: string, labId: string) {
    const invoice = await this.invoiceModel.findOne({ _id: new Types.ObjectId(id), labId: new Types.ObjectId(labId) })
      .populate({
        path: 'patientId',
        select: `fullName patientId gender contactNumber dateOfBirth dobPrecision birthYear patientType `
      })
      .populate('createdBy', 'name');

    if (!invoice) {
      throw new BadRequestException("Invoice not found");
    }
    invoice.patientId = this.normalizePatient(invoice.patientId);

    return invoice;
  }

  async getInvoicesForExport(
    labId: string,
    options: {
      startDate: string;
      endDate: string;
      paymentStatuses?: string[];
      search?: string;
    }
  ) {
    const MAX_EXPORT = 5000;
    const labObjectId = new Types.ObjectId(labId);

    const labSettings = await this.labSettingsModel.findOne({ labId: labObjectId });
    const labTimezone = (labSettings as any)?.timezone || "Asia/Karachi";

    const filter: any = { labId: labObjectId };

    // Date filter (timezone-aware, matching paginated endpoint)
    if (options.startDate && options.endDate) {
      const start = dayjs.utc(options.startDate).tz(labTimezone).startOf("day").toDate();
      const end = dayjs.utc(options.endDate).tz(labTimezone).endOf("day").toDate();
      filter.createdAt = { $gte: start, $lte: end };
    }

    // Payment status filter
    if (options.paymentStatuses && options.paymentStatuses.length > 0) {
      filter.paymentStatus = { $in: options.paymentStatuses };
    }

    // Search
    if (options.search && options.search.trim().length > 1) {
      const safeSearch = options.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(safeSearch, "i");
      const isInvoiceNumber = /^[A-Za-z]{2,}-\d+$/.test(options.search.trim());

      if (isInvoiceNumber) {
        filter.invoiceNumber = { $regex: `^${safeSearch}`, $options: "i" };
      } else {
        const patients = await this.patientModel
          .find({ labId: labObjectId, fullName: { $regex: regex } }, { _id: 1 })
          .limit(50)
          .lean();
        const patientIds = patients.map((p) => p._id);
        if (patientIds.length === 0) {
          return { invoices: [], truncated: false };
        }
        filter.patientId = { $in: patientIds };
      }
    }

    const invoices = await this.invoiceModel
      .find(filter)
      .sort({ _id: -1 })
      .limit(MAX_EXPORT + 1)
      .populate({
        path: "patientId",
        select: "fullName patientId gender contactNumber dateOfBirth dobPrecision birthYear patientType",
      })
      .populate("createdBy", "name")
      .lean();

    const truncated = invoices.length > MAX_EXPORT;
    const data = truncated ? invoices.slice(0, MAX_EXPORT) : invoices;

    const normalized = data.map((inv: any) => ({
      ...inv,
      patientId: inv.patientId ? this.normalizePatient(inv.patientId) : null,
    }));

    return { invoices: normalized, truncated };
  }

  // -------------Export Data
  async getFinanceExportData(
    labId: string,
    options: {
      startDate: string;
      endDate: string;
      paymentStatuses?: string[];
      includeExpenses: boolean;
      search?: string;
    }
  ) {
    const { invoices, truncated: invoicesTruncated } =
      await this.getInvoicesForExport(labId, {
        startDate: options.startDate,
        endDate: options.endDate,
        paymentStatuses: options.paymentStatuses,
        search: options.search,
      });

    let expenses: any[] = [];
    let expensesTruncated = false;

    if (options.includeExpenses) {
      const expResult = await this.expenseService.getExpensesForExport(
        labId,
        options.startDate,
        options.endDate,
      );
      expenses = expResult.expenses;
      expensesTruncated = expResult.truncated;
    }

    const totalBilled = invoices.reduce((s, i: any) => s + (i.totalAmount || 0), 0);
    const totalCollected = invoices.reduce((s, i: any) => s + (i.paidAmount || 0), 0);
    const totalPending = totalBilled - totalCollected;
    const totalExpenses = expenses.reduce((s, e: any) => s + (e.amount || 0), 0);

    return {
      invoices,
      expenses,
      totals: { totalBilled, totalCollected, totalPending, totalExpenses },
      truncated: invoicesTruncated || expensesTruncated,
    };
  }

  //-------------------Get Invoice Status for Dily tests
  async getInvoicesByDateRange(labId: string, startDate: Date, endDate: Date) {
    const invoice = await this.invoiceModel.find({
      labId: new Types.ObjectId(labId),
      createdAt: { $gte: startDate, $lte: endDate }
    })
      .populate('testIds')
      .populate({
        path: 'patientId',
        select: 'fullName patientId gender contactNumber dateOfBirth dobPrecision birthYear patientType'
      });

    if (!invoice || invoice.length === 0) return [];
    return invoice.map((inv: any) => {
      if (inv.patientId) {
        inv.patientId = this.normalizePatient(inv.patientId);
      }
      return inv;
    });
  }

}

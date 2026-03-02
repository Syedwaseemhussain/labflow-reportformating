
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
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);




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
      .populate({
        path: 'patientId',
        select: `fullName patientId gender contactNumber dateOfBirth dobPrecision birthYear patientType `
      })
      .populate('createdBy', 'name');
    return result.map((inv: any) => {
      if (inv.patientId) {
        inv.patientId = this.normalizePatient(inv.patientId);
      }
      return inv;
    });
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

      // ✅ STEP 3: Prepare and insert test data
      const testData = await Promise.all(
        tests.map(async (test) => {
          let snapshotDoctorName: string | null = null;
          let doctorObjectId: Types.ObjectId | undefined;

          if (test.referredDoctorId) {
            const doctor = await this.doctorModel.findOne({
              _id: new Types.ObjectId(test.referredDoctorId),
              labId: new Types.ObjectId(user.labId),
            }).select('doctorName').lean();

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

      insertedTests = await this.patientTestModel.insertMany(testData, { session, ordered: false });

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

      await invoice.save();

      // ✅ STEP 7: Update doctor commissions (CRITICAL - FINANCIAL)
      await Promise.all(insertedTests.map(async (test) => {
        if (test.referredDoctorId) {
          await this.updateDoctorCommission(test, user.labId);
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
          const doctor = await this.doctorModel.findOne({
            _id: new Types.ObjectId(test.referredDoctorId),
            labId: new Types.ObjectId(user.labId),
          }).select('doctorName').lean();

          doctorObjectId = new Types.ObjectId(test.referredDoctorId);
          snapshotDoctorName = doctor?.doctorName?.trim() || null;
        }
        else if (test.referredByName) {
          snapshotDoctorName = test.referredByName.trim();
        }
        //checking already in invoice
        const existingTest = test.patientTestId
          ? await this.patientTestModel.findOne({
            $and: [
              { _id: new Types.ObjectId(test.patientTestId) },
              { _id: { $in: invoice.testIds } },
              { lab: new Types.ObjectId(user.labId) },
              { patient: new Types.ObjectId(data.patientId) },
              { visitDate: invoice.visitDate },
            ],
          }).session(session)
          : null;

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
        await this.patientTestModel.bulkWrite(testOperations, { session, ordered: false });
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
      // ❌ ROLLBACK ON ERROR
      await session.abortTransaction();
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

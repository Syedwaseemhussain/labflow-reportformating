
import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Invoice, InvoiceDocument } from './schemas/invoice.schema';
import { InvoiceCounterSchema } from './schemas/invoice-counter.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { generateInvoiceNumber } from '@shared/common/utils/generate-invoice-number';
import { generateReferenceId } from '@/shared/common/utils/generate-reference-id';
import { Doctor, DoctorDocument } from '@/modules/panel doctors/schemas/doctor.schema';
import { User, UserDocument } from '@/modules/user-management/users/schemas/user.schema';
import { Patient, PatientDocument } from '@/modules/patients/schemas/patient.schema';
import { PatientAccessService } from '@/modules/patient-access/patient-access.service';
import { LabSettings, LabSettingsSchema } from '@/modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { HealthPackage, HealthPackageDocument, HealthPackageSchema } from '@/modules/laboratories/lab-tests/schemas/health-package.schema';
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

    @InjectModel(Doctor.name)
    private doctorModel: Model<DoctorDocument>,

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
    discountType,
    discount,
    fixedDiscount,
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

  }) {

    const patient = await this.patientModel.findOne({
      _id: new Types.ObjectId(patientId),
      labId: new Types.ObjectId(user.labId),
    });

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

    try {
      // ✅ STEP 1: Duplicate test prevention
      const testIdsForCheck = tests.map(t => new Types.ObjectId(t.test));
      const existingTests = await this.patientTestModel.find({
        lab: new Types.ObjectId(user.labId),
        patient: new Types.ObjectId(patientId),
        test: { $in: testIdsForCheck },
        visitDate: finalVisitDate,
        status: { $in: ["pending", "in-progress"] },
      });

      if (existingTests.length > 0) {
        const names = existingTests.map(t => t.testName).join(', ');
        throw new BadRequestException(`Tests already assigned: ${names}`);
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
      }));


      // ✅ STEP 8: Generate access pin (non-critical)
      try {
        if (invoice) {
          await this.patientAccessService.generateAccessPin(
            patientId,
            user.labId,
            invoice.id.toString()
          );
        }
      } catch (pinError) {
        this.logger.warn('Access pin generation failed', pinError.stack);
      }

      return { invoice, tests: insertedTests };
    } catch (error: any) {
      this.logger.error('Invoice creation failed, rolling back', error.stack);

      // ✅ FIX 4: Proper null checks in rollback
      // Rollback tests if inserted
      if (insertedTests.length > 0) {
        const testIds = insertedTests.map((t) => t._id);
        await this.patientTestModel
          .deleteMany({ _id: { $in: testIds } })
          .catch((rollbackError) =>
            this.logger.error('Rollback failed for tests', rollbackError.stack)
          );
      }

      // Rollback invoice if created
      if (invoice && '_id' in invoice) {
        await this.invoiceModel
          .deleteOne({ _id: invoice._id })
          .catch((rollbackError) =>
            this.logger.error('Rollback failed for invoice', rollbackError.stack)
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
      discountType?: 'percentage' | 'fixed';
      discount?: number;
      fixedDiscount?: number;
      paymentStatus?: string;
      paymentMethod?: string;
      bankName?: string;
      paidAmount?: number;
    },
    user: { _id: string; labId: string; labShortCode: string }
  ) {


    const invoice = await this.invoiceModel.findOne({
      _id: new Types.ObjectId(invoiceId),
      labId: new Types.ObjectId(user.labId),
    });
    if (!invoice) throw new BadRequestException('Invoice not found');

    if (data.patientId.toString() !== invoice.patientId.toString()) {
      const patient = await this.patientModel.findOne({
        _id: new Types.ObjectId(data.patientId),
        labId: new Types.ObjectId(user.labId),
      });

      if (!patient) {
        throw new BadRequestException("Invalid patient for this lab");
      }
    }

    // ✅ STORE ORIGINAL STATE FOR ROLLBACK
    const originalInvoiceState = {
      testIds: [...invoice.testIds],
      subtotal: invoice.subtotal,
      discount: invoice.discount,
      totalAmount: invoice.totalAmount,
      paidAmount: invoice.paidAmount,
      paymentStatus: invoice.paymentStatus,
      paymentMethod: invoice.paymentMethod,
      bankName: invoice.bankName,
    };

    const originalTests = await this.patientTestModel.find({
      _id: { $in: invoice.testIds }
    });

    // ✅ TRACK ALL OPERATIONS FOR ROLLBACK
    const rollbackOps: {
      type: 'test_create' | 'test_update' | 'commission_update' | 'commission_revert';
      data: any;
      revert: () => Promise<void>;
    }[] = [];

    let syncedTestIds: Types.ObjectId[] = [];
    let newlyCreatedTestIds: Types.ObjectId[] = [];
    let testsWithCommissionUpdates: any[] = [];

    try {
      // ✅ STEP 1: Pre-fetch existing tests
      const testIdsForCheck = data.tests.map(t => new Types.ObjectId(t.test));
      const existingTests = await this.patientTestModel.find({
        lab: new Types.ObjectId(user.labId),
        patient: new Types.ObjectId(data.patientId),
        test: { $in: testIdsForCheck },
        visitDate: invoice.visitDate,
      });

      const existingTestMap = new Map(
        existingTests.map(t => [t.test.toString(), t])
      );

      // ✅ FIX: Properly type the testOperations array
      const testOperations: any[] = []; // ✅ Type as any[] to avoid TypeScript issues
      syncedTestIds = [];

      for (const test of data.tests) {
        const existingTest = existingTestMap.get(test.test);

        if (existingTest) {
          // ✅ UPDATE existing test
          const oldPrice = existingTest.price;
          const oldDoctorId = existingTest.referredDoctorId?.toString();
          const newDoctorId = test.referredDoctorId;

          const needsCommissionUpdate = oldPrice !== test.price || oldDoctorId !== newDoctorId;

          if (needsCommissionUpdate) {
            testsWithCommissionUpdates.push({
              existingTest: { ...existingTest.toObject() },
              newData: test,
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
                  referredDoctorId: test.referredDoctorId ? new Types.ObjectId(test.referredDoctorId) : undefined,
                  referredByName: test.referredByName || "",
                }
              }
            }
          });

          // ✅ Add rollback operation for test update
          rollbackOps.push({
            type: 'test_update',
            data: { testId: existingTest._id, originalData: existingTest.toObject() },
            revert: async () => {
              await this.patientTestModel.findByIdAndUpdate(
                existingTest._id,
                { $set: existingTest.toObject() }
              );
            }
          });

          syncedTestIds.push(existingTest._id);
        } else {
          // ✅ CREATE new test
          const newTestId = new Types.ObjectId();
          const newTestData = {
            _id: newTestId,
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
            status: "pending" as const,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          // ✅ FIX: Proper insert operation
          testOperations.push({
            insertOne: { document: newTestData }
          });

          newlyCreatedTestIds.push(newTestId);
          syncedTestIds.push(newTestId);

          // ✅ Add rollback operation for test creation
          rollbackOps.push({
            type: 'test_create',
            data: { testId: newTestId },
            revert: async () => {
              await this.patientTestModel.deleteOne({ _id: newTestId });
            }
          });

          if (test.referredDoctorId) {
            testsWithCommissionUpdates.push({
              testId: newTestId,
              newData: test,
              operation: 'create'
            });
          }
        }
      }

      // ✅ STEP 3: Execute all test operations (atomic)
      if (testOperations.length > 0) {
        await this.patientTestModel.bulkWrite(testOperations, { ordered: false });
      }

      // ✅ STEP 4: Handle commission updates (CRITICAL - NO SILENT CATCH)
      for (const commissionUpdate of testsWithCommissionUpdates) {
        if (commissionUpdate.operation === 'update') {
          // ✅ Revert old commission first
          if (commissionUpdate.existingTest.referredDoctorId) {
            await this.revertDoctorCommission(commissionUpdate.existingTest, user.labId);

            // ✅ Track commission revert for rollback
            rollbackOps.push({
              type: 'commission_revert',
              data: {
                test: commissionUpdate.existingTest,
                doctorId: commissionUpdate.existingTest.referredDoctorId
              },
              revert: async () => {
                await this.updateDoctorCommission(commissionUpdate.existingTest, user.labId);
              }
            });
          }

          // ✅ Apply new commission
          if (commissionUpdate.newData.referredDoctorId) {
            const updatedTest = await this.patientTestModel.findById(commissionUpdate.existingTest._id);
            if (updatedTest) {
              await this.updateDoctorCommission(updatedTest, user.labId);

              // ✅ Track commission update for rollback
              rollbackOps.push({
                type: 'commission_update',
                data: {
                  test: updatedTest.toObject(),
                  doctorId: commissionUpdate.newData.referredDoctorId
                },
                revert: async () => {
                  await this.revertDoctorCommission(updatedTest, user.labId);
                }
              });
            }
          }
        } else if (commissionUpdate.operation === 'create') {
          // ✅ Apply commission for new test
          const newTest = await this.patientTestModel.findById(commissionUpdate.testId);
          if (newTest && commissionUpdate.newData.referredDoctorId) {
            await this.updateDoctorCommission(newTest, user.labId);

            // ✅ Track commission update for rollback
            rollbackOps.push({
              type: 'commission_update',
              data: {
                test: newTest.toObject(),
                doctorId: commissionUpdate.newData.referredDoctorId
              },
              revert: async () => {
                await this.revertDoctorCommission(newTest, user.labId);
              }
            });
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
        });

        if (testsToRemove.length !== toRemove.length) {
          throw new BadRequestException("Cannot remove completed tests");
        }

        // ✅ Revert commissions and track for rollback
        for (const test of testsToRemove) {
          if (test.referredDoctorId) {
            await this.revertDoctorCommission(test, user.labId);

            rollbackOps.push({
              type: 'commission_revert',
              data: { test: test.toObject(), doctorId: test.referredDoctorId },
              revert: async () => {
                await this.updateDoctorCommission(test, user.labId);
              }
            });
          }
        }

        await this.patientTestModel.deleteMany({
          _id: { $in: toRemove.map((id) => new Types.ObjectId(id)) }
        });

        // ✅ Track test deletion for rollback
        rollbackOps.push({
          type: 'test_create', // Re-creating deleted tests
          data: { tests: testsToRemove.map(t => t.toObject()) },
          revert: async () => {
            await this.patientTestModel.insertMany(testsToRemove.map(t => t.toObject()));
          }
        });
      }

      // ✅ STEP 6: Calculate amounts
      const currentPatientTests = await this.patientTestModel.find({
        _id: { $in: syncedTestIds },
      });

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
      await invoice.save();

      return {
        invoice,
        tests: currentPatientTests,
      };

    } catch (error: any) {
      this.logger.error('Invoice update failed, performing rollback', error.stack);

      // ✅ COMPREHENSIVE ROLLBACK
      try {
        // Rollback in reverse order
        for (const op of rollbackOps.reverse()) {
          await op.revert();
        }

        // Restore original invoice state
        await this.invoiceModel.findByIdAndUpdate(invoiceId, {
          $set: originalInvoiceState
        });

      } catch (rollbackError) {
        this.logger.error('ROLLBACK FAILED! Manual intervention required', rollbackError.stack);
        throw new BadRequestException("Invoice update failed and rollback also failed. Manual intervention required.");
      }

      throw error;
    }
  }

  // ✅ Helper functions for doctor commissions
  private async updateDoctorCommission(test: any, labId: string) {
    if (!test.referredDoctorId) return;

    const doctor = await this.doctorModel.findOne({
      _id: new Types.ObjectId(test.referredDoctorId),
      labId: new Types.ObjectId(labId),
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

  private async revertDoctorCommission(test: any, labId: string) {
    if (!test.referredDoctorId) return;

    await this.doctorModel.findByIdAndUpdate(test.referredDoctorId, {
      $pull: {
        patients: {
          test: test.test,
          patient: test.patient,
          visitDate: test.visitDate
        }
      }
    });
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
      .populate('patientId', 'fullName contactNumber')
      .populate('createdBy', 'name');

    if (!invoice) {
      throw new BadRequestException("Invoice not found");
    }

    return invoice;
  }

  //-------------------Get Invoice Status for Dily tests
  async getInvoicesByDateRange(labId: string, startDate: Date, endDate: Date) {
    const invoice = await this.invoiceModel.find({  // ✅ await add karo
      labId: new Types.ObjectId(labId),
      createdAt: {
        $gte: startDate,
        $lte: endDate
      }
    }).populate('testIds').populate('patientId');

    if (!invoice || invoice.length === 0) {
      return []; // ✅ Empty array return karo, error nahi
    }
    return invoice;
  }

}

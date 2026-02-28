import { Injectable, BadRequestException, NotFoundException, Logger, Type } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, PipelineStage } from 'mongoose';
import { PatientTest, PatientTestDocument } from './schemas/patient-test.schema';
import { CreatePatientTestDto } from './dto/create-patient-test.dto';
import { Doctor, DoctorDocument } from '@/modules/panel_doctors/schemas/doctor.schema';
import { TestResult, TestResultDocument } from '@modules/laboratories/test-results/schemas/test-result.schema';
import { SampleCollection, SampleCollectionDocument } from '@modules/laboratories/sample-collection/schemas/sample-collection.schema';
import { Invoice, InvoiceDocument } from '@/modules/finances/invoices/schemas/invoice.schema';
import { LabSettings, LabSettingsDocument } from '@modules/laboratories/lab-settings/schemas/lab-settings.schema';

import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);

import { formatCurrency } from '@/shared/common/utils/helpers';



const LAB_TIMEZONE = 'Asia/Karachi';

export interface PatientTestWithSample extends PatientTest {
  sampleNumber?: string | null;
  _isSampleValid?: boolean | null;
}


@Injectable()
export class PatientTestService {
  private readonly logger = new Logger(PatientTestService.name);
  constructor(
    @InjectModel(PatientTest.name)
    private readonly testModel: Model<PatientTestDocument>,

    @InjectModel(TestResult.name)
    private readonly resultModel: Model<TestResultDocument>,

    @InjectModel(Doctor.name)
    private readonly doctorModel: Model<DoctorDocument>,

    @InjectModel(SampleCollection.name)
    private readonly sampleCollectionModel: Model<SampleCollectionDocument>,

    @InjectModel(Invoice.name)
    private readonly invoiceModel: Model<InvoiceDocument>,

    @InjectModel(LabSettings.name)
    private readonly labSettingsModel: Model<LabSettingsDocument>,
  ) { }

  private calculateCommission(price: number, commissionRate: number = 15): number {
    return (price * commissionRate) / 100;
  }

  /**
   * ✅ Create a new patient test securely under a lab
   * Lab ID is enforced via user context, not trusted from input
   */
  async create(testDto: CreatePatientTestDto, user: any): Promise<PatientTest> {
    const labId = user.labId;
    const visitDate = testDto.visitDate
      ? dayjs(testDto.visitDate).tz(LAB_TIMEZONE).startOf('day').utc().toDate()
      : dayjs().tz(LAB_TIMEZONE).startOf('day').utc().toDate();
    //const LAB_TIMEZONE = 'Asia/Karachi';
    // 🔒 Check for duplicate test
    const alreadyExists = await this.testModel.findOne({
      lab: new Types.ObjectId(labId),
      patient: new Types.ObjectId(testDto.patient),
      test: new Types.ObjectId(testDto.testId),
      status: { $in: ["pending", "in-progress"] }
    });

    if (alreadyExists) {
      throw new BadRequestException('This test is already assigned to the patient.');
    }
    let referredByName = testDto.referredByName;
    if (!referredByName && testDto.referredDoctorId) {
      // Doctor ki ID hai, naam nikaal lo backend se
      const doctor = await this.doctorModel.findOne({
        _id: testDto.referredDoctorId,
        labId: new Types.ObjectId(labId)
      }).lean(); referredByName = doctor?.doctorName || "";
    }

    //console.log("🟩 Received DTO:", testDto);


    // ✅ Create test within lab scope
    const newTest = await this.testModel.create({
      patient: new Types.ObjectId(testDto.patient),
      test: new Types.ObjectId(testDto.testId),
      lab: new Types.ObjectId(labId),
      testName: testDto.testName,
      price: testDto.price,
      assignedBy: testDto.assignedBy ? new Types.ObjectId(testDto.assignedBy) : undefined,
      visitDate,
      referredDoctorId: testDto.referredDoctorId ? new Types.ObjectId(testDto.referredDoctorId) : undefined,
      referredByName,
      status: testDto.status ?? "pending",
      sampleStatus: testDto.sampleStatus ?? "pending",
    }); //console.log("🟩 newTest:", newTest);


    // 🔐 Validate doctor lab ownership before updating referrals
    if (testDto.referredDoctorId) {
      const doctor = await this.doctorModel.findOne({
        _id: new Types.ObjectId(testDto.referredDoctorId),
        labId: new Types.ObjectId(labId),
      });

      if (doctor) {
        const commissionEarned = this.calculateCommission(newTest.price, doctor.commission || 15);

        await this.doctorModel.findOneAndUpdate(
          {
            _id: testDto.referredDoctorId,
            labId: new Types.ObjectId(labId),
          },
          {
            $push: {
              patients: {
                patient: newTest.patient,
                test: newTest.test,
                visitDate: visitDate,
                commissionEarned,
              },
            },
          }
        );
      }
    }

    return newTest;
  }

  /**
   * ✅ Get tests by patient ID, scoped to current lab
   */
  async getTestsByPatient(patientId: string, labId: string): Promise<PatientTest[]> {
    return this.testModel
      .find({ patient: new Types.ObjectId(patientId), lab: new Types.ObjectId(labId) })
      .populate({ path: 'test', model: 'LabTest' })
      .populate('patient')
      .exec();
  }

  // ----------------Sample Number Display on invoice-----------
  async getTestsByInvoice(invoiceNumber: string, labId: string): Promise<PatientTest[]> {
    const invoice = await this.invoiceModel
      .findOne({ invoiceNumber, labId: new Types.ObjectId(labId) })
      .select('testIds')
      .lean();

    if (!invoice?.testIds?.length) return [];

    return this.testModel
      .find({ _id: { $in: invoice.testIds } })
      .select('testName price status sampleStatus sampleCollectionType visitDate')
      .lean();
  }


  //--------------------Fetch sample Number------------------------
  async attachSampleNumbersToTests(
    patientTests: PatientTest[],
    labId: string
  ): Promise<PatientTestWithSample[]> {
    if (!patientTests?.length) return [];
    if (!Types.ObjectId.isValid(labId)) throw new BadRequestException('Invalid labId');

    const testIds = patientTests.map(pt => pt.test?.toString?.() ?? pt.test);

    this.logger.debug('Attaching sample numbers', {
      testCount: testIds.length,
    });

    const samples = await this.sampleCollectionModel.find(
      {
        testIds: { $in: testIds },
        labId: new Types.ObjectId(labId)
      },
      { sampleNumber: 1, testIds: 1 }
    ).lean();

    const sampleMap = new Map<string, string>();
    samples.forEach(sample => {
      sample.testIds.forEach(tid => {
        sampleMap.set(tid.toString(), sample.sampleNumber);
      });
    });

    return patientTests.map(pt => {
      const isCollected = pt.sampleStatus === "collected";
      const labTestId = pt.test?.toString?.() ?? pt.test;
      const sampleNumber = isCollected ? sampleMap.get(labTestId) : null;

      return {
        ...pt,
        sampleNumber,
        _isSampleValid: isCollected ? !!sampleNumber : null
      } as PatientTestWithSample;
    });

  }

  /**
   * ✅ Get tests for the current lab, filtered optionally by date
   */
  async getTestsByLab(labId: string, startDate?: string, endDate?: string): Promise<PatientTest[]> {
    try {
      const query: any = { lab: new Types.ObjectId(labId) };

      if (startDate && endDate) {
        const start = dayjs(startDate).tz(LAB_TIMEZONE).startOf('day').utc().toDate();
        const end = dayjs(endDate).tz(LAB_TIMEZONE).endOf('day').utc().toDate();

        if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
          query.visitDate = {
            $gte: start,
            $lte: end,
          };
        }
      }
      return this.testModel
        .find(query)
        .populate('test')
        .populate('patient')
        .exec();
    } catch (err) {
      this.logger.error('getTestsByLab Error', err.stack);
      throw new Error('Server crash in getTestsByLab');
    }
  }

  /**
   * ✅ Update test status securely under current lab
   */
  async updateStatus(id: string, status: string, labId: string, printedOnly?: boolean) {
    const objectId = new Types.ObjectId(id);
    const labObjectId = new Types.ObjectId(labId);

    // ✅ Single database call for patient test with test data
    const pt = await this.testModel.findOne({
      _id: objectId,
      lab: labObjectId
    }).populate('test').lean();

    if (!pt) throw new NotFoundException('Patient test not found');

    const testDoc = pt.test as any;
    const testType = testDoc?.testType?.toLowerCase() || 'pathology';
    const isCultureTest = !!testDoc?.isCultureTest;

    // ✅ Early return for 'in-progress' status
    if (status === 'in-progress') {
      return await this.testModel.findOneAndUpdate(
        { _id: objectId, lab: labObjectId },
        { $set: { status } },
        { new: true }
      );
    }

    // ✅ Pre-check for completion/approval statuses
    const isCompletionStatus = status === 'completed' || status === 'approved';

    if (isCompletionStatus) {
      // ✅ Single database call for test result
      const testResult = await this.resultModel.findOne({
        patientTest: objectId,
        lab: labObjectId
      }).lean();

      // 🔬 CULTURE TEST LOGIC
      if (isCultureTest) {
        if (!testResult?.cultureData) {
          throw new BadRequestException(
            'Culture data required before completing the test.'
          );
        }

        const { noGrowth, organisms } = testResult.cultureData;

        if (!noGrowth && (!organisms || organisms.length === 0)) {
          throw new BadRequestException(
            'Organisms must be added before completing culture test.'
          );
        }

      }
      // 🧪 NORMAL PATHOLOGY TEST LOGIC
      else if (testType === 'pathology') {

        const hasFilledParams = (testResult?.parameters || []).some(
          (p) => typeof p.value !== 'undefined' && String(p.value).trim() !== ''
        );

        if (!hasFilledParams) {
          throw new BadRequestException(
            'At least one parameter value required before completing the test.'
          );
        }
      }

      // 🖼 Radiology: check for attachments (unless printedOnly is true)
      if (testType === 'radiology' && !printedOnly) {
        if (!testResult?.attachments?.length) {
          throw new BadRequestException(
            'At least one scan/image required before completing the radiology test.'
          );
        }
      }
    }

    // ✅ Final status update
    return this.testModel.findOneAndUpdate(
      { _id: objectId, lab: labObjectId },
      { $set: { status } },
      { new: true }
    );
  }

  //---------------Displaying Data at Test Management tab--------------------

  async getPaginatedTestsByLab(
    labId: string,
    filters: {
      startDate?: string;
      endDate?: string;
      status?: string;
      search?: string;
      patientId?: string;
      referenceId?: string;
      patientName?: string;
    },
    page: number = 1,
    limit: number = 20
  ) {
    limit = Math.min(limit, 200); // 🛡️ Safeguard against massive payloads
    if (!Types.ObjectId.isValid(labId)) throw new BadRequestException("Invalid labId");

    // ✅ 1. Lab timezone fetch karo
    const labSettings = await this.labSettingsModel.findOne({ labId: new Types.ObjectId(labId) });
    const labTimezone = labSettings?.timezone || "Asia/Karachi";

    // ✅ BASE PIPELINE (without pagination)
    const basePipeline: PipelineStage[] = [
      // STAGE 1: Base matching
      {
        $match: {
          lab: new Types.ObjectId(labId),
          ...(filters.status && filters.status !== "all" && { status: filters.status }),
        }
      },

      // STAGE 2: Date filter
      ...(filters.startDate && filters.endDate ? [{
        $match: {
          visitDate: {
            $gte: dayjs.utc(filters.startDate).tz(labTimezone).startOf('day').toDate(),
            $lte: dayjs.utc(filters.endDate).tz(labTimezone).endOf('day').toDate()
          }
        }
      }] : []),

      // STAGE 3: Join patient
      {
        $lookup: {
          from: "patients",
          localField: "patient",
          foreignField: "_id",
          as: "patient"
        }
      },
      { $unwind: "$patient" },

      // STAGE 4: Join test
      {
        $lookup: {
          from: "labtests",
          localField: "test",
          foreignField: "_id",
          as: "test"
        }
      },
      { $unwind: "$test" },

      // ✅ STAGE 5: Join assignedBy user (NEW)
      {
        $lookup: {
          from: "users", // Ensure this is your users collection name
          localField: "assignedBy",
          foreignField: "_id",
          as: "assignedBy"
        }
      },
      {
        $unwind: {
          path: "$assignedBy",
          preserveNullAndEmptyArrays: true
        }
      },

      // STAGE 6: Join samples
      {
        $lookup: {
          from: "samplecollections",
          let: {
            patientId: "$patient._id",
            testId: "$test._id"
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: [{ $toString: "$patient" }, { $toString: "$$patientId" }] },
                    { $in: ["$$testId", "$testIds"] },
                    { $eq: [{ $toString: "$labId" }, { $toString: new Types.ObjectId(labId) }] }
                  ]
                }
              }
            },
            {
              $project: {
                sampleNumber: 1,
                collectionSpot: 1,
                collectionDate: 1,
                collectionTime: 1
              }
            }
          ],
          as: "samples"
        }
      },

      // STAGE 7: Invoice lookup for referenceId
      {
        $lookup: {
          from: "invoices",
          let: { patientTestId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $in: ["$$patientTestId", "$testIds"]
                }
              }
            },
            { $project: { referenceId: 1 } },
            { $limit: 1 }
          ],
          as: "invoiceData"
        }
      },

      // ✅ STAGE 8: COMBINED FILTERS (Better approach)
      {
        $match: {
          // Patient ID filter
          ...(filters.patientId && {
            "patient.patientId": { $regex: filters.patientId, $options: "i" }
          }),

          // Patient Name filter  
          ...(filters.patientName && {
            "patient.fullName": { $regex: filters.patientName, $options: "i" }
          }),

          // Reference ID filter (FIXED)
          ...(filters.referenceId && {
            $expr: {
              $gt: [
                {
                  $size: {
                    $filter: {
                      input: "$invoiceData",
                      as: "inv",
                      cond: {
                        $eq: ["$$inv.referenceId", filters.referenceId] // ✅ EXACT MATCH
                      }
                    }
                  }
                },
                0
              ]
            }
          }),

          // Search filter (if no specific filters applied)
          ...(filters.search && !filters.patientId && !filters.referenceId && !filters.patientName && {
            $or: [
              { "patient.fullName": { $regex: filters.search, $options: "i" } },
              { "test.testName": { $regex: filters.search, $options: "i" } },
              { "samples.sampleNumber": { $regex: filters.search, $options: "i" } },
              { "samples.collectionSpot": { $regex: filters.search, $options: "i" } },
              ...(filters.search ? [{ "assignedBy.name": { $regex: filters.search, $options: "i" } }] : []),
              {
                $expr: {
                  $gt: [
                    {
                      $size: {
                        $filter: {
                          input: "$invoiceData",
                          as: "inv",
                          cond: {
                            $regexMatch: {
                              input: "$$inv.referenceId",
                              regex: filters.search,
                              options: "i"
                            }
                          }
                        }
                      }
                    },
                    0
                  ]
                }
              }
            ]
          })
        }
      }
    ];

    // ✅ DATA PIPELINE (with pagination)
    const dataPipeline: PipelineStage[] = [
      ...basePipeline,
      { $sort: { createdAt: -1 } },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      {
        $project: {
          _id: 1,
          patient: 1,
          test: 1,
          sampleCollectionType: 1,
          status: 1,
          price: 1,
          createdAt: 1,
          visitDate: 1,
          sampleNumber: { $arrayElemAt: ["$samples.sampleNumber", 0] },
          collectionSpot: { $arrayElemAt: ["$samples.collectionSpot", 0] },
          collectionDate: { $arrayElemAt: ["$samples.collectionDate", 0] },
          collectionTime: { $arrayElemAt: ["$samples.collectionTime", 0] },
          sampleStatus: 1,
          referenceId: { $arrayElemAt: ["$invoiceData.referenceId", 0] },
          assignedBy: {
            _id: "$assignedBy._id",
            name: "$assignedBy.name",
          },
          cancelledBy: {
            _id: "$assignedBy._id",
            name: "$assignedBy.name",
          },
          _isSampleValid: {
            $and: [
              { $eq: ["$sampleStatus", "collected"] },
              { $ne: [{ $arrayElemAt: ["$samples.sampleNumber", 0] }, null] }
            ]
          }
        }
      }
    ];

    // ✅ COUNT PIPELINE (correct approach)
    const countPipeline: PipelineStage[] = [
      ...basePipeline,
      { $count: "total" }
    ];

    const [data, total] = await Promise.all([
      this.testModel.aggregate(dataPipeline).exec(),
      this.testModel.aggregate(countPipeline).exec()
    ]);

    return {
      data,
      total: total[0]?.total || 0,
      page,
      pageSize: limit
    };
  }


  // ---------------Cancel Test---------------
  async cancelTest(testId: string, labId: string, userId: string, reason: string) {
    if (!Types.ObjectId.isValid(testId) || !Types.ObjectId.isValid(labId)) {
      throw new BadRequestException('Invalid IDs');
    }
    // Step 1: Find the test
    const test = await this.testModel.findOne({
      _id: new Types.ObjectId(testId),
      lab: new Types.ObjectId(labId),
    });

    if (!test) throw new NotFoundException('Test not found');


    // Step 2: Validate status
    if (["completed", "approved"].includes(test.status)) {
      throw new BadRequestException('Cannot cancel a completed or approved test.');
    }

    if (test.status === "cancelled") {
      throw new BadRequestException('This test is already cancelled.');
    }

    // Step 3: Find related invoice
    const invoice = await this.invoiceModel.findOne({
      testIds: new Types.ObjectId(testId),
      labId: new Types.ObjectId(labId),
      deleted: { $ne: true }
    });

    // Keep old state for rollback
    const oldStatus = test.status;


    // Step 4: Update test status to "cancelled"
    test.status = "cancelled";
    test.cancelledBy = new Types.ObjectId(userId);
    test.cancelledAt = new Date();
    test.cancelReason = reason;

    await test.save();

    try {
      // Step 5: Update invoice if exists
      const invoiceUpdateResult = invoice
        ? await this.updateInvoiceAfterTestCancellation(invoice, test, userId, reason) : null;

      // Step 6: Return success response
      return {
        message: "Test cancelled successfully.",
        testId,
        status: test.status,
        reason,
        invoiceUpdated: !!invoiceUpdateResult,
        newInvoiceAmount: invoiceUpdateResult?.totalAmount,
        previousAmount: invoice?.totalAmount
      };
    } catch (err) {
      // Step 7: Rollback test if invoice fails
      this.logger.error('Invoice update failed', err.stack);
      await this.testModel.findByIdAndUpdate(test._id, {
        status: oldStatus,
        $unset: { cancelledBy: "", cancelledAt: "", cancelReason: "" }
      });
      throw new BadRequestException("Test cancellation failed. Rolled back safely.");
    }
  }

  /**
   * ✅ Private method to update invoice after test cancellation
   */

  private async updateInvoiceAfterTestCancellation(
    invoice: any,
    cancelledTest: any,
    userId: string,
    reason: string
  ) {
    try {
      const activeTests = await this.testModel.find({
        _id: { $in: invoice.testIds },
        status: { $ne: 'cancelled' },
        lab: invoice.labId
      });

      const newSubtotal = activeTests.reduce((sum, test) => sum + test.price, 0);
      const discountAmount = (newSubtotal * invoice.discount) / 100;
      const newTotalAmount = newSubtotal - discountAmount;

      // ✅ CHECK IF CANCELLED TEST WAS FROM DUE AMOUNT
      const wasDueAmount = cancelledTest.price <= (invoice.totalAmount - invoice.paidAmount);

      let newPaidAmount = invoice.paidAmount;
      let actualRefund = 0;

      if (wasDueAmount) {
        // ✅ Cancelled test was from due amount - NO REFUND
        newPaidAmount = invoice.paidAmount; // No change
        actualRefund = 0;
      } else {
        // ✅ Cancelled test was from paid amount - REFUND NEEDED
        actualRefund = Math.max(0, invoice.paidAmount - newTotalAmount);
        newPaidAmount = Math.min(invoice.paidAmount, newTotalAmount);
      }

      const pendingAmount = Math.max(0, newTotalAmount - newPaidAmount);

      // ✅ DETERMINE PAYMENT STATUS
      let newPaymentStatus = invoice.paymentStatus;
      if (newTotalAmount === 0) {
        newPaymentStatus = 'Cancelled';
      } else if (actualRefund > 0) {
        newPaymentStatus = 'Adjusted';
      } else if (pendingAmount > 0) {
        newPaymentStatus = 'Partially Paid';
      } else {
        newPaymentStatus = 'Paid'; // ✅ Yahan jayega - due 0 hai
      }

      const updateData: any = {
        subtotal: newSubtotal,
        totalAmount: newTotalAmount,
        paidAmount: newPaidAmount,
        paymentStatus: newPaymentStatus,
        pendingAmount: pendingAmount
      };

      // ✅ ONLY SHOW REFUND IF ACTUALLY REFUNDED
      if (actualRefund > 0) {
        const labSettings = await this.labSettingsModel.findOne({
          labId: invoice.labId
        });
        const labCurrency = labSettings?.currency;

        if (newPaymentStatus === 'Adjusted') {
          updateData.bankName = `Adjusted: Refunded: ${formatCurrency(actualRefund, labCurrency)} | Reason: ${reason}`;
        }
      }

      return await this.invoiceModel.findByIdAndUpdate(
        invoice._id,
        updateData,
        { new: true }
      );

    } catch (error) {
      this.logger.error('Invoice update failed', { invoiceId: invoice._id });
      return null;
    }
  }

  // Cancel all patient tests
  async cancelAllPatientTests(patientId: string, labId: string, userId: string, reason: string) {

    // Step 1: Fetch active tests for the patient
    const tests = await this.testModel.find({
      patient: new Types.ObjectId(patientId), // ✅ "68ce9b30eead9a92c4e62d11"
      lab: new Types.ObjectId(labId),
      status: { $in: ['pending', 'in-progress'] }
    });

    if (tests.length === 0) {
      throw new BadRequestException('No active tests found for this patient');
    }

    // Step 2: Fetch related invoices
    const testIds = tests.map(test => test._id);
    const invoices = await this.invoiceModel.find({
      testIds: { $in: testIds },
      labId: new Types.ObjectId(labId),
      deleted: { $ne: true }
    });

    // Step 3: Save previous state for rollback
    const previousStates = tests.map(test => ({
      id: test._id,
      status: test.status
    }));

    // Step 4: Cancel all tests in bulk
    const bulkTestUpdates = tests.map(test => ({
      updateOne: {
        filter: { _id: test._id },
        update: {
          $set: {
            status: "cancelled",
            cancelledBy: new Types.ObjectId(userId),
            cancelledAt: new Date(),
            cancelReason: reason
          }
        }
      }
    }));

    await this.testModel.bulkWrite(bulkTestUpdates)

    // ✅ THEN update all invoices ONCE
    try {
      const invoiceUpdatePromises = invoices.map(invoice =>
        this.updateInvoiceAfterMultipleCancellations(invoice, tests, userId, reason)
      );
      await Promise.all(invoiceUpdatePromises);
    } catch (err) {
      this.logger.error('Invoice update failed', err.stack);
      // Rollback tests to previous state if invoice update fails
      const rollbackBulk = previousStates.map(prev => ({
        updateOne: {
          filter: { _id: prev.id },
          update: {
            $set: { status: prev.status },
            $unset: { cancelledBy: "", cancelledAt: "", cancelReason: "" }
          }
        }
      }));
      await this.testModel.bulkWrite(rollbackBulk);
      throw new BadRequestException('Failed to update invoices. Tests rollback completed.');
    }

    return {
      message: `Successfully cancelled ${tests.length} tests for patient`,
      cancelledTests: tests.length
    };
  }

  private async updateInvoiceAfterMultipleCancellations(
    invoice: any,
    cancelledTests: any[],
    userId: string,
    reason: string
  ) {
    try {
      // ✅ Get CURRENT active tests (after cancellations)
      const activeTests = await this.testModel.find({
        _id: { $in: invoice.testIds },
        status: { $ne: 'cancelled' },
        lab: invoice.labId
      });

      const newSubtotal = activeTests.reduce((sum, test) => sum + test.price, 0);
      const discountAmount = (newSubtotal * invoice.discount) / 100;
      const newTotalAmount = newSubtotal - discountAmount;

      const refundAmount = Math.max(0, invoice.paidAmount - newTotalAmount);

      let newPaymentStatus = invoice.paymentStatus;
      if (newTotalAmount === 0) {
        newPaymentStatus = 'Cancelled';
      } else if (newTotalAmount < invoice.totalAmount) {
        newPaymentStatus = 'Adjusted';
      }

      let newPaidAmount = invoice.paidAmount;
      if (refundAmount > 0) {
        newPaidAmount = newTotalAmount;
      }

      const labSettings = await this.labSettingsModel.findOne({
        labId: invoice.labId
      });
      const labCurrency = labSettings?.currency;

      const updateData: any = {
        subtotal: newSubtotal,
        totalAmount: newTotalAmount,
        paidAmount: newPaidAmount,
        paymentStatus: newPaymentStatus
      };

      // ✅ MULTIPLE TESTS information
      const cancelledTestNames = cancelledTests.map(test => test.testName).join(', ');
      const totalCancelledAmount = cancelledTests.reduce((sum, test) => sum + test.price, 0);

      if (newPaymentStatus === 'Cancelled') {
        const readableInfo = `All Tests Cancelled | Refund: ${formatCurrency(refundAmount, labCurrency)} | Reason: ${reason}`;
        updateData.bankName = readableInfo;
      } else if (newPaymentStatus === 'Adjusted') {
        const readableInfo = `Multiple Cancelled: ${cancelledTestNames} | Refunded: ${formatCurrency(totalCancelledAmount, labCurrency)} | Reason: ${reason}`;
        updateData.bankName = readableInfo;
      }

      return await this.invoiceModel.findByIdAndUpdate(
        invoice._id,
        updateData,
        { new: true }
      );

    } catch (error) {
      this.logger.error('Invoice update error in multiple cancellations', error.stack);
      return null;
    }
  }


}

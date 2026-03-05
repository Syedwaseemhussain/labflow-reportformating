import { Injectable, NotFoundException, BadRequestException, ForbiddenException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LabTest, LabTestDocument } from '../lab-tests/schemas/lab-test.schema';
import { TestResult, TestResultDocument } from './schemas/test-result.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { UpdateTestResultDto } from './dto/update-test-result.dto';
import { CreateTestResultDto } from './dto/create-test-result.dto';
import { CreateCultureResultDto } from './dto/create-culture-result.dto';
import { Patient, PatientDocument } from '@modules/patients/schemas/patient.schema';
import { SampleCollection, SampleCollectionDocument } from '@modules/laboratories/sample-collection/schemas/sample-collection.schema';
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';

@Injectable()
export class TestResultsService {
  constructor(

    @InjectModel(LabTest.name)
    private readonly labTestModel: Model<LabTestDocument>,

    @InjectModel(TestResult.name)
    private readonly resultModel: Model<TestResultDocument>,

    @InjectModel(PatientTest.name)
    private readonly patientTestModel: Model<PatientTestDocument>,

    @InjectModel(Patient.name)
    private readonly patientModel: Model<PatientDocument>,

    @InjectModel('SampleCollection')
    private readonly sampleCollectionModel: Model<SampleCollectionDocument>,

    @InjectModel(Invoice.name)
    private readonly invoiceModel: Model<InvoiceDocument>,


  ) { }

  /**
   * Shared status computation logic
   */
  computeStatuses(results: any[]) {
    return results.map((report) => {

      const test = report.patientTest?.test;

      const testType = test?.testType || "Pathology";
      const isCulture = !!test?.isCultureTest;

      let computedStatus = "pending";

      // ───────── Radiology ─────────
      if (testType === "Radiology") {

        if (report.findings)
          computedStatus = "completed";
        else if (report.status === "in-progress")
          computedStatus = "in-progress";
        else
          computedStatus = "pending";
      }

      // ───────── Culture ─────────
      else if (isCulture) {

        const culture = report.cultureData;

        if (!culture) {
          computedStatus = "pending";
        } else {

          const ready =
            culture.noGrowth === true ||
            (culture.organisms && culture.organisms.length > 0);

          if (ready && report.doctorRemarks)
            computedStatus = "approved";
          else if (ready)
            computedStatus = "completed";
          else
            computedStatus = "pending";
        }
      }

      // ───────── Pathology ─────────
      else {

        const hasParams =
          (report.parameters || []).some(
            (p: any) => p.value && String(p.value).trim() !== ""
          );

        const isApproved =
          report.noInterpretationRequired === true ||
          (report.doctorRemarks && report.doctorRemarks.trim().length > 0);

        if (hasParams && isApproved)
          computedStatus = "approved";
        else if (hasParams)
          computedStatus = "completed";
        else if (report.status === "in-progress")
          computedStatus = "in-progress";
        else
          computedStatus = "pending";
      }

      return {
        ...report,
        status: computedStatus,
      };
    });
  }

  /**
 * Add referenceId to test results data
 */
  private async addReferenceIdToResults(results: any[], labId: string) {
    if (!results.length) return results;

    // Get unique patient IDs
    const patientIds = [...new Set(results.map(r =>
      r.patient?._id?.toString() || r.patient.toString()
    ))];

    // Fetch invoices
    const invoices = await this.invoiceModel.find({
      patientId: { $in: patientIds.map(id => new Types.ObjectId(id)) },
      labId: new Types.ObjectId(labId)
    }).select({ patientId: 1, referenceId: 1 }).lean();

    // Create mapping
    const invoiceMap = new Map();
    invoices.forEach(inv => invoiceMap.set(inv.patientId.toString(), inv.referenceId));

    // Add referenceId to each result
    return results.map(result => {
      const patientId = result.patient?._id?.toString() || result.patient.toString();
      return {
        ...result,
        referenceId: invoiceMap.get(patientId) || null
      };
    });
  }

  /**   * Create new test result   */
  async create(dto: CreateTestResultDto, user: any): Promise<TestResult> {

    // 1. Fetch the associated lab test to check its type and ownership
    //const labTest = await this.labTestModel.findById(dto.test);

    const labTest = await this.labTestModel.findOne({
      _id: new Types.ObjectId(dto.test),
      labId: new Types.ObjectId(user.labId),
    });
    if (!labTest) {
      throw new BadRequestException('Test not found for this lab');
    }

    // 2. Validate that the patient test exists and belongs to this lab
    const patientTest = await this.patientTestModel.findOne({
      _id: dto.patientTest,
      lab: user.labId
    }).select('_id');

    if (!patientTest) {
      throw new ForbiddenException("Invalid patientTest for this lab");
    }

    // 3. Prevent duplicate result for same patientTest+lab
    const existing = await this.resultModel.findOne({
      patientTest: new Types.ObjectId(dto.patientTest),
      lab: new Types.ObjectId(user.labId),
    });
    if (existing) {
      throw new ConflictException('Result for this patientTest already exists');
    }

    // 🔬 CULTURE VALIDATION
    if (labTest.isCultureTest) {

      if (!dto.cultureData) {
        throw new BadRequestException('Culture data is required');
      }

      if (!dto.cultureData.noGrowth && !dto.cultureData.organisms?.length) {
        throw new BadRequestException('Organisms required when noGrowth is false');
      }

      if (dto.cultureData.noGrowth && dto.cultureData.organisms?.length) {
        throw new BadRequestException('Organisms must be empty when noGrowth is true');
      }

      if (dto.parameters?.length) {
        throw new BadRequestException('Culture tests cannot have parameters');
      }

    } else {
      if (dto.cultureData) {
        throw new BadRequestException('Culture data not allowed for non-culture tests');
      }
    }

    // 2. Construct clean payload
    const payload: Partial<TestResult> = {
      test: new Types.ObjectId(dto.test),
      patientTest: new Types.ObjectId(dto.patientTest),
      patient: new Types.ObjectId(dto.patient),
      lab: new Types.ObjectId(user.labId),
      createdBy: new Types.ObjectId(user._id),
      reportedBy: new Types.ObjectId(user._id),
      status: dto.status || "pending",
      findings: dto.findings || undefined,
      parameters: (dto.parameters || []).map((p) => ({
        ...p,
        value: p.value ?? "",
      })),
      cultureData: dto.cultureData,
      attachments: dto.attachments || [],
      printedOnly: dto.printedOnly ?? false,
    };

    // 3. Save and return
    const result = new this.resultModel(payload);
    return result.save();
  }


  /**   * Get by patient test (single)   */


  async getByPatientTest(patientTestId: string, labId: string) {
    // Result fetch with all population
    const result = await this.resultModel
      .findOne({
        patientTest: new Types.ObjectId(patientTestId),
        lab: new Types.ObjectId(labId)
      })
      .populate({
        path: 'patientTest',
        populate: [
          {
            path: 'patient', select:
              'fullName patientId mrNo gender dateOfBirth dobPrecision birthYear contactNumber idType idNumber email',
          },
          { path: 'test', select: 'testName testType isCultureTest  domain testCategory clinicalInterpretationHtml hasClinicalInterpretation showGraph' },
          { path: 'referredDoctorId', select: 'doctorName specialization mobile_number' }
        ],
      })
      .populate({
        path: 'reportedBy',
        model: 'User',
        select: 'name email role jobTitle',
        populate: {
          path: 'role',
          model: 'Role',
          select: 'name',
        },
      })
      .lean();

    // Sample collection fetch
    const sample = await this.sampleCollectionModel.findOne({
      patientTestIds: { $in: [new Types.ObjectId(patientTestId)] },
      labId: new Types.ObjectId(labId)
    }).lean();

    // Get previous results if result exists
    let previousResults: any[] = [];
    if (result) {
      previousResults = await this.getPreviousTestResults(
        result.patient?._id?.toString() || result.patient.toString(),
        result.test?._id?.toString() || result.test.toString(),
        labId,
        result._id.toString(),
        2
      );
    }


    // Return combined result
    return {
      ...result,
      sampleCollection: sample || null,
      previousResults: previousResults      // Add previous results
    };
  }


  /**   * Update test result   */
  async updateTestResult(testResultId: string, dto: UpdateTestResultDto, user: any) {
    const update: any = {};
    if (dto.parameters !== undefined)
      update.parameters = dto.parameters.map((p) => ({
        ...p,
        value: p.value ?? "",
      }));
    if (dto.attachments !== undefined) update.attachments = dto.attachments;
    if (dto.doctorRemarks !== undefined) update.doctorRemarks = dto.doctorRemarks;
    if (dto.noInterpretationRequired !== undefined)
      update.noInterpretationRequired = dto.noInterpretationRequired;
    if (dto.findings !== undefined) update.findings = dto.findings;
    if (dto.printedOnly !== undefined) update.printedOnly = dto.printedOnly;
    if (dto.cultureData !== undefined) update.cultureData = dto.cultureData;

    update.reportedBy = new Types.ObjectId(user._id);


    const result = await this.resultModel.findOneAndUpdate(
      { _id: new Types.ObjectId(testResultId), lab: new Types.ObjectId(user.labId) },
      update,
      { new: true }
    );
    if (!result) throw new NotFoundException("Test result not found.");
    return result;
  }


  /**
   * Used inside lab to get reportable patient tests
   */
  // async getReportablePatientTests(labId: string) {

  //   // 1. Patient tests fetch
  //   const patientTests = await this.patientTestModel
  //     .find({ lab: new Types.ObjectId(labId) })
  //     .populate('patient')
  //     .populate('test')
  //     .lean();


  //   // 3. Results fetch
  //   const results = await this.resultModel
  //     .find({ lab: new Types.ObjectId(labId) })
  //     .populate({
  //       path: 'reportedBy',
  //       select: 'name email role',
  //       populate: { path: 'role', select: 'name' },
  //     })
  //     .exec();

  //   const resultMap = new Map(results.map(r => [r.patientTest.toString(), r.toObject()]));

  //   // 4. Map each test with status & sample info
  //   return patientTests.map(pt => {
  //     const result = resultMap.get(pt._id.toString());
  //     const test = pt && (pt as any).test;
  //     const testType = typeof test === "object" && test !== null && "testType" in test
  //       ? (test as any).testType
  //       : "Pathology";

  //     let status = "pending";

  //     if (testType === "Radiology") {
  //       if (result?.findings) status = "completed";
  //       else if (result) status = "in-progress";
  //       else status = "pending";
  //     } else {
  //       const hasParams = (result?.parameters || []).length > 0;
  //       const hasRemarks = !!result?.doctorRemarks;
  //       if (hasParams && hasRemarks) status = "approved";
  //       else if (hasParams) status = "completed";
  //       else if (result) status = "in-progress";
  //       else status = "pending";
  //     }

  //     // ✅ Only include sampleNumber for Pathology


  //     return {
  //       _id: result?._id || pt._id,
  //       patientTest: pt,
  //       createdAt: (result as any)?.createdAt || (pt as any)?.createdAt,
  //       reportedBy: result?.reportedBy || null,
  //       status,
  //     };
  //   });
  // }

  /**
   * Get single report by ID
   */
  async getReportById(id: string, labId: string) {
    const result = await this.resultModel
      .findOne({ _id: new Types.ObjectId(id), lab: new Types.ObjectId(labId) })
      .populate({
        path: 'patientTest',
        populate: [
          { path: 'patient' },
          { path: 'test' },
        ],
      })
      .populate({
        path: 'reportedBy',
        select: 'name email role jobTitle',
        populate: { path: 'role', select: 'name' },
      })
      .lean()
      .exec();

    if (!result) {
      throw new NotFoundException("Test result not found");
    }

    // Get previous results if result exists
    const previousResults = await this.getPreviousTestResults(
      result.patient?._id?.toString() || result.patient.toString(),
      result.test?._id?.toString() || result.test.toString(),
      labId,
      result._id.toString(),
      2
    );
    return {
      ...result,
      previousResults: previousResults
    };
  }

  /**
   * Get all reports (legacy)
   */
  async getAllReportsLegacy(labId: string) {
    const results = await this.resultModel
      .find({ lab: new Types.ObjectId(labId) })
      .populate({
        path: 'patientTest',
        populate: [
          { path: 'patient', select: 'fullName patientId' },
          { path: 'test', select: 'testName testType testCategory isCultureTest  clinicalInterpretationHtml hasClinicalInterpretation' },
        ],
      })
      .populate('reportedBy', 'name role email jobTitle')
      .lean();

    return this.computeStatuses(results);
  }

  /**
   * Get reports by patient ObjectId (lab internal view)
   */
  async getReportsByPatient(patientId: string, labId: string) {
    const results = await this.resultModel.find({
      patient: new Types.ObjectId(patientId),
      lab: new Types.ObjectId(labId),
    })
      .populate({
        path: 'patientTest',
        populate: [
          {
            path: 'patient',
            select: 'fullName patientId mrNo gender dateOfBirth birthYear contactNumber idType idNumber email'
          },
          {
            path: 'test'
          }
        ]
      })
      .populate('reportedBy')
      .populate('createdBy')
      .sort({ createdAt: -1 })
      .lean();

    // console.log('Results found to Lab Attendant:', results.length);
    const resultsWithStatus = this.computeStatuses(results);
    return await this.addReferenceIdToResults(resultsWithStatus, labId);
  }

  /**
   * Get reports by patient code (patient self view)
   */
  async getReportsSelfPatient(patientId: string, labId: string) {
    // 1. Patient find karein
    const patientDoc = await this.patientModel.findOne({
      patientId,
      $or: [
        { lab: new Types.ObjectId(labId) },
        { labId: new Types.ObjectId(labId) }
      ]
    }).exec();

    if (!patientDoc) throw new NotFoundException("Patient not found");

    // 2. Test results fetch karein
    const results = await this.resultModel.find({
      patient: patientDoc._id,
      lab: new Types.ObjectId(labId),
    })
      .populate({
        path: 'patientTest',
        populate: [{ path: 'patient' }, { path: 'test' }],
      })
      .populate('reportedBy')
      .populate('createdBy')
      .sort({ createdAt: -1 })
      .lean();

    if (results.length === 0) return [];

    // 3. Payment invoices single query mein fetch karein
    const patientTestIds = results.map(result =>
      (result as any).patientTest?._id || (result as any).patientTest
    ).filter(Boolean);

    const invoices = await this.invoiceModel.find({
      testIds: { $in: patientTestIds },
      labId: new Types.ObjectId(labId),
    })
      .select('testIds paymentStatus paidAmount totalAmount')
      .lean();

    // 4. Payment map create karein
    const paymentMap = new Map();
    invoices.forEach(invoice => {
      invoice.testIds.forEach((testId: Types.ObjectId) => {
        paymentMap.set(testId.toString(), {
          paymentStatus: invoice.paymentStatus,
          paidAmount: invoice.paidAmount,
          totalAmount: invoice.totalAmount
        });
      });
    });

    // 5. Results ke saath payment data merge karein
    const resultsWithPayment = results.map(result => {
      const resultAny = result as any;
      const patientTestId = resultAny.patientTest?._id?.toString() || resultAny.patientTest?.toString();
      const invoiceData = paymentMap.get(patientTestId);
      const test = resultAny.patientTest?.test;

      return {
        ...resultAny,
        labId: labId,
        testResultId: resultAny._id?.toString(),
        testName: test?.testName,
        testCategory: test?.testCategory,
        testType: test?.testType,
        paymentStatus: invoiceData?.paymentStatus || 'unpaid',
        paidAmount: invoiceData?.paidAmount || 0,
        totalAmount: invoiceData?.totalAmount || 0
      };
    });

    const resultsWithStatus = this.computeStatuses(resultsWithPayment);

    // 6. Previous results add karein
    const resultsWithPrevious = await Promise.all(
      resultsWithStatus.map(async (result) => {
        const previousResults = await this.getPreviousTestResults(
          result.patient?._id?.toString() || (result as any).patient.toString(),
          result.test?._id?.toString() || (result as any).test.toString(),
          labId,
          (result as any)._id.toString(),
          2
        );

        return {
          ...result,
          previousResults
        };
      })
    );

    return await this.addReferenceIdToResults(resultsWithPrevious, labId);
  }
  // ✅ OPTIMIZED: Single query for all previous results
  private async getPreviousResultsForAll(results: any[], labId: string) {
    if (results.length === 0) return results;

    const patientTestPairs = results.map(result => ({
      patientId: result.patient?._id?.toString() || (result as any).patient.toString(),
      testId: result.test?._id?.toString() || (result as any).test.toString(),
      currentResultId: (result as any)._id.toString()
    }));

    // Yahan pe aap ek hi query mein sabke previous results fetch kar sakte hain
    // Implementation depends on your getPreviousTestResults function

    // For now, returning as is to maintain functionality
    return await Promise.all(
      results.map(async (result) => {
        const previousResults = await this.getPreviousTestResults(
          result.patient?._id?.toString() || (result as any).patient.toString(),
          result.test?._id?.toString() || (result as any).test.toString(),
          labId,
          (result as any)._id.toString(),
          2
        );

        return {
          ...result,
          previousResults: previousResults
        };
      })
    );
  }


  async getSelfReportById(reportId: string, patientId: string, labId: string) {
    // 1. Find the patient
    const patientDoc = await this.patientModel.findOne({
      patientId,
      $or: [
        { lab: new Types.ObjectId(labId) },
        { labId: new Types.ObjectId(labId) }
      ]
    }).lean();

    if (!patientDoc) throw new NotFoundException("Patient not found");

    // 2. Find the report (by TestResult._id)
    const reportObjectId = Types.ObjectId.isValid(reportId)
      ? new Types.ObjectId(reportId)
      : null;

    const populateReport = (query: any) =>
      query
        .populate({
          path: 'patientTest',
          populate: [
            { path: 'patient', select: 'fullName gender dateOfBirth dobPrecision birthYear patientId mrNo' },
            { path: 'test', select: 'testName testType' },
          ],
        })
        .populate('reportedBy', 'name email jobTitle')
        .lean();

    let report = reportObjectId
      ? await populateReport(
        this.resultModel.findOne({
          _id: reportObjectId,
          lab: new Types.ObjectId(labId),
          patient: patientDoc._id,
        })
      )
      : null;

    // Fallback: some clients send PatientTest._id instead of TestResult._id
    if (!report && reportObjectId) {
      report = await populateReport(
        this.resultModel.findOne({
          patientTest: reportObjectId,
          lab: new Types.ObjectId(labId),
          patient: patientDoc._id,
        })
      );
    }
    if (!report) throw new NotFoundException("Report not found");

    // ✅ FIXED: Invoice table se payment status fetch karein
    const reportAny = report as any;
    const patientTestId = reportAny.patientTest?._id || reportAny.patientTest;

    const invoice = await this.invoiceModel.findOne({
      testIds: patientTestId,
      labId: new Types.ObjectId(labId),
    })
      .select('paymentStatus paidAmount totalAmount')
      .lean();

    // ✅ Payment check from invoice
    const paymentStatus = invoice?.paymentStatus;
    if (!paymentStatus || paymentStatus.toLowerCase() !== 'paid') {
      throw new ForbiddenException(
        `Payment required to access this report. Current status: ${paymentStatus || 'unpaid'}`
      );
    }

    // 3. Get previous results if they exist
    let previousResults: any[] = [];

    if (report) {
      previousResults = await this.getPreviousTestResults(
        reportAny.patient.toString(),
        reportAny.test.toString(),
        labId,
        reportAny._id.toString(),
        2
      );
    }

    const computedReport = this.computeStatuses([report])[0];
    const test = reportAny.patientTest?.test;

    // ✅ Payment fields add karein response mein
    return {
      ...computedReport,
      labId: labId,
      testResultId: reportAny._id?.toString(),
      testName: test?.testName,
      testCategory: test?.testCategory,
      testType: test?.testType,
      paymentStatus: paymentStatus,
      paidAmount: invoice?.paidAmount,
      totalAmount: invoice?.totalAmount,
      previousResults: previousResults
    };
  }


  /**
   * Get paginated reports (admin / lab dashboard)
   */
  async getReportsPaginated(
    labId: string,
    { page = 1, limit = 20, status, search, startDate, endDate }
  ) {
    const matchStage: any = { lab: new Types.ObjectId(labId) };

    // Date filters
    if (startDate && !isNaN(Date.parse(startDate))) {
      matchStage.createdAt = { ...matchStage.createdAt, $gte: new Date(startDate) };
    }
    if (endDate && !isNaN(Date.parse(endDate))) {
      matchStage.createdAt = { ...matchStage.createdAt, $lte: new Date(endDate) };
    }

    const pipeline: any[] = [
      { $match: matchStage },

      // Lookup patientTest → patient + test
      {
        $lookup: {
          from: "patienttests",
          localField: "patientTest",
          foreignField: "_id",
          as: "patientTest",
          pipeline: [
            {
              $lookup: {
                from: "patients",
                localField: "patient",
                foreignField: "_id",
                as: "patient",
                pipeline: [{ $project: { fullName: 1, patientId: 1 } }],
              },
            },
            {
              $lookup: {
                from: "labtests",
                localField: "test",
                foreignField: "_id",
                as: "test",
                pipeline: [
                  {
                    $project: {
                      testName: 1, testType: 1, testCategory: 1, isCultureTest: 1, clinicalInterpretationHtml: 1, hasClinicalInterpretation: 1
                    }
                  },
                ],
              },
            },
            { $unwind: { path: "$patient", preserveNullAndEmptyArrays: true } },
            { $unwind: { path: "$test", preserveNullAndEmptyArrays: true } },
          ],
        },
      },
      { $unwind: { path: "$patientTest", preserveNullAndEmptyArrays: true } },

      // Lookup reportedBy → user + role
      {
        $lookup: {
          from: "users",
          localField: "reportedBy",
          foreignField: "_id",
          as: "reportedBy",
          pipeline: [
            { $project: { name: 1, email: 1, role: 1 } },
            {
              $lookup: {
                from: "roles",
                localField: "role",
                foreignField: "_id",
                as: "role",
                pipeline: [{ $project: { name: 1 } }],
              },
            },
            { $unwind: { path: "$role", preserveNullAndEmptyArrays: true } },
          ],
        },
      },
      { $unwind: { path: "$reportedBy", preserveNullAndEmptyArrays: true } },

      // ✅ CORRECTED: Invoice lookup by SPECIFIC TEST ID (not patient ID)
      {
        $lookup: {
          from: "invoices",
          let: { patientTestId: "$patientTest._id" },
          pipeline: [
            {
              $match: {
                $expr: { $in: ["$$patientTestId", "$testIds"] },
                labId: new Types.ObjectId(labId)
              }
            },
            {
              $project: {
                referenceId: 1,
                paymentStatus: 1,
                paidAmount: 1,
                totalAmount: 1
              }
            },
            { $sort: { createdAt: -1 } },
            { $limit: 1 }
          ],
          as: "invoiceData"
        }
      },
      {
        $addFields: {
          referenceId: {
            $ifNull: [
              { $arrayElemAt: ["$invoiceData.referenceId", 0] },
              null
            ]
          },
          // ✅ SAB FIELDS EK HI $addFields KE ANDAR
          paymentStatus: {
            $ifNull: [
              { $arrayElemAt: ["$invoiceData.paymentStatus", 0] },
              "unpaid"
            ]
          },
          paidAmount: {
            $ifNull: [
              { $arrayElemAt: ["$invoiceData.paidAmount", 0] },
              0
            ]
          },
          totalAmount: {
            $ifNull: [
              { $arrayElemAt: ["$invoiceData.totalAmount", 0] },
              0
            ]
          }
        }
      },

      // Compute status inside aggregation
      {
        $addFields: {
          computedStatus: {
            $switch: {
              branches: [
                {
                  case: {
                    $and: [
                      { $eq: ["$patientTest.test.testType", "Radiology"] },
                      { $ifNull: ["$findings", false] },
                    ],
                  },
                  then: "completed",
                },
                {
                  case: {
                    $and: [
                      { $eq: ["$patientTest.test.testType", "Radiology"] },
                      { $in: ["$status", ["in-progress", "completed"]] },
                    ],
                  },
                  then: "$status",
                },
                {
                  case: {
                    $and: [
                      { $ne: ["$patientTest.test.testType", "Radiology"] },
                      { $gt: [{ $size: { $ifNull: ["$parameters", []] } }, 0] },
                      {
                        $or: [
                          { $eq: ["$noInterpretationRequired", true] },
                          {
                            $gt: [
                              { $strLenCP: { $ifNull: ["$doctorRemarks", ""] } },
                              0
                            ]
                          }
                        ]
                      },
                    ],
                  },
                  then: "approved",
                },
                {
                  case: {
                    $and: [
                      { $ne: ["$patientTest.test.testType", "Radiology"] },
                      { $gt: [{ $size: { $ifNull: ["$parameters", []] } }, 0] },
                    ],
                  },
                  then: "completed",
                },
                {
                  case: {
                    $and: [
                      { $ne: ["$patientTest.test.testType", "Radiology"] },
                      { $in: ["$status", ["in-progress", "completed"]] },
                    ],
                  },
                  then: "$status",
                },
              ],
              default: "pending",
            },
          },
        },
      },

      // ✅ NOW SEARCH WILL WORK - referenceId available before search
      ...(search
        ? [
          {
            $match: {
              $or: [
                { "patientTest.patient.fullName": { $regex: search, $options: "i" } },
                { "patientTest.patient.patientId": { $regex: search, $options: "i" } },
                { "patientTest.test.testName": { $regex: search, $options: "i" } },
                { "patientTest.test.testType": { $regex: search, $options: "i" } },
                { "referenceId": { $regex: search, $options: "i" } } // ✅ NOW THIS WILL WORK
              ],
            },
          },
        ]
        : []),

      // Status filter
      ...(status && status !== "all"
        ? [{ $match: { computedStatus: status.toLowerCase() } }]
        : []),

      // Facet: totalCount + statusCounts + paginated data
      {
        $facet: {
          metadata: [{ $count: "total" }],
          statusCounts: [
            { $group: { _id: "$computedStatus", count: { $sum: 1 } } },
          ],
          data: [
            { $sort: { createdAt: -1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit + 1 },
          ],
        },
      },
      { $unwind: { path: "$metadata", preserveNullAndEmptyArrays: true } },
    ];

    const [result] = await this.resultModel.aggregate(pipeline);

    if (!result?.metadata) {
      return {
        data: [],
        totalCount: 0,
        statusCounts: {},
        page,
        totalPages: 0,
      };
    }

    // Format counts
    const statusCounts = (result.statusCounts || []).reduce((acc, s) => {
      acc[s._id] = s.count;
      return acc;
    }, {} as Record<string, number>);

    let finalData = this.computeStatuses(result.data || []);

    return {
      data: finalData,
      totalCount: result.metadata.total,
      statusCounts,
      page,
      totalPages: Math.ceil(result.metadata.total / limit),
    };
  }



  /**
 * Get previous test results for comparison
 */
  async getPreviousTestResults(patientId: string, testId: string, labId: string, currentResultId: string, limit: number = 2) {
    const results = await this.resultModel
      .find({
        patient: new Types.ObjectId(patientId),
        test: new Types.ObjectId(testId),
        lab: new Types.ObjectId(labId),
        _id: { $ne: new Types.ObjectId(currentResultId) } // Exclude current result
      })
      .populate({
        path: 'patientTest',
        populate: [{ path: 'patient' }, { path: 'test' }],
      })
      .sort({ createdAt: -1 }) // Latest first
      .limit(limit)
      .lean();

    return this.computeStatuses(results);
  }

  /**
 * Get bulk report
 */

  async bulkFetchReports(
    reportIds: string[],
    labId: string,
    options: {
      includePreviousResults?: boolean;
      includePaymentInfo?: boolean
    } = {}
  ) {
    const { includePreviousResults = true, includePaymentInfo = true } = options;

    // ✅ VALIDATION: Empty array check
    if (!reportIds || reportIds.length === 0) {
      return [];
    }

    // ✅ VALIDATION: Convert to ObjectIds with error handling
    const objectIds = reportIds.map(id => {
      try {
        return new Types.ObjectId(id);
      } catch {
        throw new BadRequestException(`Invalid report ID: ${id}`);
      }
    });

    // ✅ SINGLE OPTIMIZED AGGREGATION PIPELINE
    const pipeline: any[] = [
      // Match only requested reports
      {
        $match: {
          _id: { $in: objectIds },
          lab: new Types.ObjectId(labId)
        }
      },

      // Lookup patientTest with all necessary data
      {
        $lookup: {
          from: "patienttests",
          localField: "patientTest",
          foreignField: "_id",
          as: "patientTest",
          pipeline: [
            {
              $lookup: {
                from: "patients",
                localField: "patient",
                foreignField: "_id",
                as: "patient",
                pipeline: [{
                  $project: {
                    fullName: 1,
                    patientId: 1,
                    mrNo: 1,
                    gender: 1,
                    dateOfBirth: 1,
                    dobPrecision: 1,
                    birthYear: 1,
                    contactNumber: 1,
                    idType: 1,
                    idNumber: 1,
                    email: 1
                  }
                }],
              },
            },
            {
              $lookup: {
                from: "labtests",
                localField: "test",
                foreignField: "_id",
                as: "test",
                pipeline: [{
                  $project: {
                    testName: 1,
                    testType: 1,
                    isCultureTest: 1,
                    domain: 1,
                    testCategory: 1,
                    clinicalInterpretationHtml: 1,
                    hasClinicalInterpretation: 1
                  }
                }],
              },
            },
            {
              $lookup: {
                from: "doctors",
                localField: "referredDoctorId",
                foreignField: "_id",
                as: "referredDoctorId",
                pipeline: [{
                  $project: {
                    doctorName: 1,
                    specialization: 1,
                    mobile_number: 1
                  }
                }],
              },
            },
            { $unwind: { path: "$patient", preserveNullAndEmptyArrays: true } },
            { $unwind: { path: "$test", preserveNullAndEmptyArrays: true } },
            { $unwind: { path: "$referredDoctorId", preserveNullAndEmptyArrays: true } },
          ],
        },
      },
      { $unwind: { path: "$patientTest", preserveNullAndEmptyArrays: true } },

      // Lookup reportedBy user with role
      {
        $lookup: {
          from: "users",
          localField: "reportedBy",
          foreignField: "_id",
          as: "reportedBy",
          pipeline: [
            { $project: { name: 1, email: 1, role: 1 } },
            {
              $lookup: {
                from: "roles",
                localField: "role",
                foreignField: "_id",
                as: "role",
                pipeline: [{ $project: { name: 1 } }],
              },
            },
            { $unwind: { path: "$role", preserveNullAndEmptyArrays: true } },
          ],
        },
      },
      { $unwind: { path: "$reportedBy", preserveNullAndEmptyArrays: true } },

      // Sample collection lookup
      {
        $lookup: {
          from: "samplecollections",
          let: { patientTestId: "$patientTest._id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $in: ["$$patientTestId", "$patientTestIds"]
                },
                labId: new Types.ObjectId(labId)
              }
            },
            { $limit: 1 }
          ],
          as: "sampleCollection"
        }
      },
      { $unwind: { path: "$sampleCollection", preserveNullAndEmptyArrays: true } },

      // ✅ CRITICAL FIX #1: Add patient and test at ROOT LEVEL
      {
        $addFields: {
          patient: "$patientTest.patient",
          test: "$patientTest.test",
          referredDoctorId: "$patientTest.referredDoctorId"
        }
      }
    ];

    // Add payment info if requested
    if (includePaymentInfo) {
      pipeline.push(
        {
          $lookup: {
            from: "invoices",
            let: { patientTestId: "$patientTest._id" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $in: ["$$patientTestId", "$testIds"]
                  },
                  labId: new Types.ObjectId(labId)
                }
              },
              {
                $project: {
                  referenceId: 1,
                  paymentStatus: 1,
                  paidAmount: 1,
                  totalAmount: 1
                }
              },
              { $sort: { createdAt: -1 } },
              { $limit: 1 }
            ],
            as: "invoiceData"
          }
        },
        {
          $addFields: {
            referenceId: { $arrayElemAt: ["$invoiceData.referenceId", 0] },
            paymentStatus: {
              $ifNull: [
                { $arrayElemAt: ["$invoiceData.paymentStatus", 0] },
                "unpaid"
              ]
            },
            paidAmount: {
              $ifNull: [
                { $arrayElemAt: ["$invoiceData.paidAmount", 0] },
                0
              ]
            },
            totalAmount: {
              $ifNull: [
                { $arrayElemAt: ["$invoiceData.totalAmount", 0] },
                0
              ]
            }
          }
        }
      );
    }

    // Execute aggregation
    const reports = await this.resultModel.aggregate(pipeline);

    // Compute statuses
    const reportsWithStatus = this.computeStatuses(reports);

    // Add previous results if requested
    if (includePreviousResults) {
      return await this.getBulkPreviousResults(reportsWithStatus, labId);
    }

    return reportsWithStatus;
  }

  // Helper method for bulk previous results - FIXED VERSION
  private async getBulkPreviousResults(reports: any[], labId: string) {
    if (!reports.length) return reports;

    // Group reports by patient+test for efficient querying
    const patientTestMap = new Map();

    reports.forEach((report, index) => {
      // ✅ NOW patient and test are at ROOT level
      const patientId = report.patient?._id?.toString() ||
        (report.patientTest?.patient?._id?.toString() || report.patient?.toString());

      const testId = report.test?._id?.toString() ||
        (report.patientTest?.test?._id?.toString() || report.test?.toString());

      if (!patientId || !testId) {
        console.warn(`Missing patient or test for report ${report._id}`);
        return;
      }

      const key = `${patientId}-${testId}`;

      if (!patientTestMap.has(key)) {
        patientTestMap.set(key, {
          patientId: new Types.ObjectId(patientId),
          testId: new Types.ObjectId(testId),
          currentResultIds: [],
          reportsIndices: []
        });
      }

      const entry = patientTestMap.get(key);
      entry.currentResultIds.push(new Types.ObjectId(report._id));
      entry.reportsIndices.push(index);
    });

    // Fetch previous results for each unique combination
    const previousResultsPromises = Array.from(patientTestMap.values()).map(async (entry) => {
      const previousResults = await this.resultModel
        .find({
          patient: entry.patientId,
          test: entry.testId,
          lab: new Types.ObjectId(labId),
          _id: { $nin: entry.currentResultIds }
        })
        .populate({
          path: 'patientTest',
          populate: [{ path: 'patient' }, { path: 'test' }],
        })
        .sort({ createdAt: -1 })
        .limit(2) // Last 2 previous results
        .lean();

      return {
        key: `${entry.patientId}-${entry.testId}`,
        previousResults: this.computeStatuses(previousResults),
        reportsIndices: entry.reportsIndices
      };
    });

    const previousResultsData = await Promise.all(previousResultsPromises);

    // Attach previous results to each report
    const finalReports = [...reports];

    previousResultsData.forEach(data => {
      data.reportsIndices.forEach(index => {
        if (finalReports[index]) {
          finalReports[index] = {
            ...finalReports[index],
            previousResults: data.previousResults
          };
        }
      });
    });

    return finalReports;
  }

}

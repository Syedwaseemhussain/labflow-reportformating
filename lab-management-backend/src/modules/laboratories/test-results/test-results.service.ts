import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TestResult, TestResultDocument } from './schemas/test-result.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { UpdateTestResultDto } from './dto/update-test-result.dto';
import { CreateTestResultDto } from './dto/create-test-result.dto';
import { Patient, PatientDocument } from '@modules/patients/schemas/patient.schema';
import { SampleCollection, SampleCollectionDocument } from '@modules/laboratories/sample-collection/schemas/sample-collection.schema';
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';

@Injectable()
export class TestResultsService {
  constructor(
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
      const test = report.patientTest && (report.patientTest as any).test;
      const testType = typeof test === "object" && test !== null && "testType" in test
        ? (test as any).testType
        : "Pathology";

      let computedStatus = "pending";

      if (testType === "Radiology") {
        if (report.findings) computedStatus = "completed";
        else if (report.status === "in-progress" || report.status === "completed") computedStatus = report.status;
        else computedStatus = "in-progress";
      } else {
        const hasTestResult = (report.parameters || []).length > 0;
        const hasRemarks = !!report.doctorRemarks;
        if (hasTestResult && hasRemarks) computedStatus = "approved";
        else if (hasTestResult) computedStatus = "completed";
        else if (report.status === "in-progress" || report.status === "completed") computedStatus = report.status;
        else computedStatus = "pending";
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
  private async addReferenceIdToResults(results: any[]) {
    if (!results.length) return results;

    // Get unique patient IDs
    const patientIds = [...new Set(results.map(r =>
      r.patient?._id?.toString() || r.patient.toString()
    ))];

    // Fetch invoices
    const invoices = await this.invoiceModel.find({
      patientId: { $in: patientIds.map(id => new Types.ObjectId(id)) }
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

  /**
   * Create new test result
   */
  async create(dto: CreateTestResultDto, user: any): Promise<TestResult> {
    // 1. Prevent duplicate result for same patientTest+lab
    const existing = await this.resultModel.findOne({
      patientTest: new Types.ObjectId(dto.patientTest),
      lab: new Types.ObjectId(user.labId),
    });
    if (existing) return existing;

    // 2. Construct clean payload
    const payload: Partial<TestResult> = {
      test: new Types.ObjectId(dto.test),
      patientTest: new Types.ObjectId(dto.patientTest),
      patient: new Types.ObjectId(dto.patient),
      lab: new Types.ObjectId(user.labId),
      createdBy: new Types.ObjectId(user._id),
      status: dto.status || "pending",
      findings: dto.findings || undefined,
      parameters: (dto.parameters || []).map((p) => ({
        ...p,
        value: p.value ?? "",
      })),
      attachments: dto.attachments || [],
      printedOnly: dto.printedOnly ?? false,
    };

    // 3. Save and return
    const result = new this.resultModel(payload);
    return result.save();
  }






  /**
   * Get by patient test (single)
   */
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
          { path: 'patient', select: 'fullName gender dateOfBirth dobPrecision birthYear patientId' },
          { path: 'test', select: 'testName testType domain testCategory' },
        ],
      })
      .populate({
        path: 'reportedBy',
        model: 'User',
        select: 'name email role',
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


  /**
   * Update test result
   */
  async updateTestResult(testResultId: string, dto: UpdateTestResultDto, user: any) {
    const update: any = {};
    if (dto.parameters !== undefined)
      update.parameters = dto.parameters.map((p) => ({
        ...p,
        value: p.value ?? "",
      }));
    if (dto.attachments !== undefined) update.attachments = dto.attachments;
    if (dto.doctorRemarks !== undefined) update.doctorRemarks = dto.doctorRemarks;
    if (dto.findings !== undefined) update.findings = dto.findings;
    if (dto.printedOnly !== undefined) update.printedOnly = dto.printedOnly;

    update.reportedBy = user._id;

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
        select: 'name email role',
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
          { path: 'test', select: 'testName testType testCategory' },
        ],
      })
      .populate('reportedBy', 'name role email')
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
        populate: [{ path: 'patient' }, { path: 'test' }],
      })
      .populate('reportedBy')
      .populate('createdBy')
      .sort({ createdAt: -1 })
      .lean();

    // console.log('Results found to Lab Attendant:', results.length);
    const resultsWithStatus = this.computeStatuses(results);
    return await this.addReferenceIdToResults(resultsWithStatus);
  }

  /**
   * Get reports by patient code (patient self view)
   */
  async getReportsSelfPatient(patientId: string, labId: string) {
    //console.log("Looking for Self patient report:", { patientId, labId });
    const patientDoc = await this.patientModel.findOne({
      patientId,
      $or: [
        { lab: new Types.ObjectId(labId) },
        { labId: new Types.ObjectId(labId) }
      ]
    }).exec() as PatientDocument | null;
    //  console.log("Result of patient lookup:", patientDoc);
    if (!patientDoc) throw new NotFoundException("Patient not found");

    // Mongoose ObjectId to string (guaranteed non-null after above check)
    const patientIdStr = patientDoc._id!.toString();

    // console.log('Looking for results with patient:', patientIdStr, typeof patientIdStr);

    const results = await this.resultModel.find({
      patient: new Types.ObjectId(patientIdStr),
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
    //console.log('Results found:', results.length);
    const resultsWithStatus = this.computeStatuses(results);
    return await this.addReferenceIdToResults(resultsWithStatus);
  }


  async getSelfReportById(reportId: string, patientId: string, labId: string) {

    //console.log('getSelfReportById params:', { reportId, patientId, labId });
    // 1. Find the patient using patientId and lab (always returns _id as ObjectId)
    const patientDoc = await this.patientModel.findOne({
      patientId,
      $or: [
        { lab: new Types.ObjectId(labId) },
        { labId: new Types.ObjectId(labId) }
      ]
    }).lean();


    //console.log("patientDoc found:", patientDoc);

    if (!patientDoc) throw new NotFoundException("Patient not found");

    // 2. Find the report (add patient: patientDoc._id for extra strictness)
    const report = await this.resultModel.findOne({
      _id: new Types.ObjectId(reportId),
      lab: new Types.ObjectId(labId),
      patient: patientDoc._id, // <-- directly filter on patient _id (ObjectId)
    })
      .populate({
        path: 'patientTest',
        populate: [
          { path: 'patient', select: 'fullName gender dateOfBirth dobPrecision birthYear patientId' },
          { path: 'test', select: 'testName testType' },
        ],
      })
      .populate('reportedBy', 'name email')
      .lean();

    // Get previous results if report exists
    let previousResults: any[] = [];
    if (report) {
      previousResults = await this.getPreviousTestResults(
        report.patient.toString(),
        report.test.toString(),
        labId,
        report._id.toString(),
        2
      );
    }

    //console.log("report found:", report);

    if (!report) throw new NotFoundException("Report not found");

    // 3. (NO extra checks needed, since already filtered above)
    const computedReport = this.computeStatuses([report])[0];

    return {
      ...computedReport,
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
                  { $project: { testName: 1, testType: 1, testCategory: 1 } },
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
                $expr: {
                  $in: ["$$patientTestId", "$testIds"]
                }
              }
            },
            { $project: { referenceId: 1 } },
            { $sort: { createdAt: -1 } }, // Latest invoice first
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
                      { $ifNull: ["$doctorRemarks", false] },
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
}

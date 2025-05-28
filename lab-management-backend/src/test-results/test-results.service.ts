import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { TestResult, TestResultDocument } from './schemas/test-result.schema';
import { PatientTest, PatientTestDocument } from '../patient-test/schemas/patient-test.schema';
import { UpdateTestResultDto } from './dto/update-test-result.dto';

@Injectable()
export class TestResultsService {
  constructor(
    @InjectModel(TestResult.name)
    private readonly resultModel: Model<TestResultDocument>,

    @InjectModel(PatientTest.name)
    private readonly patientTestModel: Model<PatientTestDocument>,
  ) {}

  async create(data: any, user: any): Promise<TestResult> {
    const result = new this.resultModel({
      ...data,
      lab: user.labId,
      createdBy: user._id,
      status: data.status || "pending",
    });
    return result.save();
  }

 async getByPatientTest(patientTestId: string, labId: string) {
   const result= await this.resultModel
     .findOne({ patientTest: patientTestId, lab: labId })
     .populate({
       path: 'patientTest',
       populate: [
         { path: 'patient', select: 'fullName gender dateOfBirth  patientId' },
         { path: 'test', select: 'testName testType domain testCategory' },
       ],
     })
     .populate({
       path: 'reportedBy',
       model: 'User', // ✅ ensure correct model
       select: 'name email role',
       populate: {
         path: 'role',
         model: 'Role', // ✅ ensure correct model
         select: 'name',
       },
     })
     .lean();
     const populatedResult = result as any;

       if (
         populatedResult?.patientTest?.patient?.dateOfBirth &&
         !populatedResult.patientTest.patient.dob
       ) {
         populatedResult.patientTest.patient.dob = populatedResult.patientTest.patient.dateOfBirth;
       }

       return populatedResult;

 }

    async updateTestResult(testResultId: string, dto: UpdateTestResultDto, user: any) {
      // Build update object from allowed fields
      const update: any = {};
      if (dto.parameters !== undefined) update.parameters = dto.parameters;
      if (dto.attachments !== undefined) update.attachments = dto.attachments;
      if (dto.doctorRemarks !== undefined) update.doctorRemarks = dto.doctorRemarks;
      if (dto.findings !== undefined) update.findings = dto.findings;
      // Always set reportedBy as current user (for audit trail)
      update.reportedBy = user._id;

      const result = await this.resultModel.findOneAndUpdate(
        { _id: testResultId, lab: user.labId },
        update,
        { new: true }
      );
      if (!result) throw new NotFoundException("Test result not found.");
      return result;
    }




  // reportable-patient-tests logic to include radiology
    async getReportablePatientTests(labId: string) {
      const patientTests = await this.patientTestModel
        .find({ lab: labId })
        .populate('patient')
        .populate('test')
        .lean();

      const results = await this.resultModel
        .find({ lab: labId })
        .populate({
          path: 'reportedBy',
          select: 'name email role',
          populate: {
            path: 'role',
            select: 'name',
          },
        })
        .exec();

      const resultMap = new Map(results.map(r => [r.patientTest.toString(), r.toObject()]));

      return patientTests.map(pt => {
        const result = resultMap.get(pt._id.toString());
       const test = pt && (pt as any).test;
       const testType = typeof test === "object" && test !== null && "testType" in test
           ? (test as any).testType
           : "Pathology";

        let status = "pending";

        if (testType === "Radiology") {
          if (result?.findings) status = "completed";
          else if (result) status = "in-progress";
          else status = "pending";
        } else {
          const hasParams = (result?.parameters || []).length > 0;
          const hasRemarks = !!result?.doctorRemarks;
          if (hasParams && hasRemarks) status = "approved";
          else if (hasParams) status = "completed";
          else if (result) status = "in-progress";
          else status = "pending";
        }

        return {
          _id: result?._id || pt._id,
          patientTest: pt,
          createdAt: (result as any)?.createdAt || (pt as any)?.createdAt,
          reportedBy: result?.reportedBy || null,
          status,
        };
      });
    }

  async getReportById(id: string, labId: string) {
    return this.resultModel
      .findOne({ _id: id, lab: labId })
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
        populate: {
          path: 'role',
          select: 'name', // This will give you: result.reportedBy.role.name === 'doctor'
        },
      })
        // ✅ updated
      .exec();
  }

  async getAllReportsLegacy(labId: string) {
      const results = await this.resultModel
        .find({ lab: labId })
        .populate({
          path: 'patientTest',
          populate: [
            { path: 'patient', select: 'fullName patientId' },
            { path: 'test', select: 'testName testType testCategory' },
          ],
        })
        .populate('reportedBy', 'name role email')
        .lean();

      return results.map((report) => {
        const test = report.patientTest && (report.patientTest as any).test;
        const testType =typeof test === "object" && test !== null && "testType" in test
            ? (test as any).testType
            : "Pathology";

        let computedStatus = "pending";

        // Radiology: status by findings, not parameters
        if (testType === "Radiology") {
          if (report.findings) computedStatus = "completed";
          else if (report.status === "in-progress" || report.status === "completed") computedStatus = report.status;
          else computedStatus = "in-progress"; // Allow start even with no params
        } else {
          // Pathology (old logic)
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

  // Get all reports for a single patient
  async getReportsByPatient(patientId: string, labId: string) {
      const results = await this.resultModel.find({
        patient: patientId,
        lab: labId,
      })
        .populate({
          path: 'patientTest',
          populate: [
            { path: 'patient' },
            { path: 'test' }
          ]
        })
        .populate('reportedBy')
        .populate('createdBy')
        .sort({ createdAt: -1 })
        .lean();

      return results.map((report) => {
       const test = report.patientTest && (report.patientTest as any).test;
       const testType =typeof test === "object" && test !== null && "testType" in test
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


}

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { NotFoundException } from "@nestjs/common";
import { TestResult, TestResultDocument } from './schemas/test-result.schema';
import { PatientTest, PatientTestDocument } from '../patient-test/schemas/patient-test.schema';
import { UpdateDoctorRemarksDto } from './dto/update-doctor-remarks.dto';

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
    return this.resultModel
      .findOne({ patientTest: patientTestId, lab: labId })
      .populate({
        path: 'patientTest',
        populate: [
          { path: 'patient', select: 'fullName gender dob patientId' },
          { path: 'test', select: 'testName testType domain testCategory' },
        ],
      })
      .populate('reportedBy', 'doctorName')
      .lean();
  }

  async updateDoctorRemarks(patientTestId: string, dto: UpdateDoctorRemarksDto, user: any) {
    const result = await this.resultModel.findOneAndUpdate(
      { patientTest: patientTestId, lab: user.labId },
      {
        doctorRemarks: dto.doctorRemarks,
        reportedBy: dto.reportedBy,
      },
      { new: true }
    );

    if (!result) {
      throw new NotFoundException('Test result not found.');
    }

    return result;
  }

  // ✅ NEW: Unified Reports Logic
  async getReportablePatientTests(labId: string) {
    const patientTests = await this.patientTestModel
      .find({ lab: labId })
      .populate('patient')
      .populate('test')
      .lean();

    const results = await this.resultModel
      .find({ lab: labId })
      .populate('reportedBy')
      .lean();

    const resultMap = new Map(results.map(r => [r.patientTest.toString(), r]));

    return patientTests.map(pt => {
      const result = resultMap.get(pt._id.toString());

      const hasParams = (result?.parameters || []).length > 0;
      const hasRemarks = !!result?.doctorRemarks;

      let status = "pending";

      if (hasParams && hasRemarks) {
        status = "approved"; // ✅ Highest priority
      } else if (hasParams && !hasRemarks) {
        status = "completed";
      } else if (result && !hasParams && !hasRemarks) {
        status = "in-progress";
      }

      return {
        _id: result?._id || pt._id,
        patientTest: pt,
        result,
        status,
        createdAt: (result as any)?.createdAt || (pt as any)?.createdAt,
        doctor: result?.reportedBy || null,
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
      .populate('reportedBy')
      .exec();
  }

  // Optional: keep legacy reports if needed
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
      .populate('reportedBy', 'doctorName')
      .lean();

    return results.map((report) => {
      const hasTestResult = (report.parameters || []).length > 0;
      const hasRemarks = !!report.doctorRemarks;
      const patientTest = report.patientTest as { status?: string };

      let computedStatus = "pending";

      if (hasTestResult && hasRemarks) {
        computedStatus = "approved"; // Highest priority
      } else if (hasTestResult && !hasRemarks) {
        computedStatus = "completed";
      } else if (report && !hasTestResult && !hasRemarks) {
        computedStatus = "in-progress";
      }


      return {
        ...report,
        status: computedStatus,
      };
    });
  }
}

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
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


  async updateDoctorRemarks(patientTestId: string, dto: UpdateDoctorRemarksDto, user: any) {
    const result = await this.resultModel.findOneAndUpdate(
      { patientTest: patientTestId, lab: user.labId },
      {
        doctorRemarks: dto.doctorRemarks,
        reportedBy: user._id,
      },
      { new: true }
    )
    .populate({
      path: 'reportedBy',
      select: 'name email role',
      populate: {
        path: 'role',
        select: 'name',
      },
    });

    if (!result) {
      throw new NotFoundException('Test result not found.');
    }

    return result;
  }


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
          select: 'name', // This will give you: result.reportedBy.role.name === 'doctor'
        },
      })

      //.lean();
      .exec();

     const resultMap = new Map(results.map(r => [r.patientTest.toString(), r.toObject()]));


    return patientTests.map(pt => {
      const result = resultMap.get(pt._id.toString());

      const hasParams = (result?.parameters || []).length > 0;
      const hasRemarks = !!result?.doctorRemarks;

      let status = "pending";
      if (hasParams && hasRemarks) status = "approved";
      else if (hasParams) status = "completed";
      else if (result) status = "in-progress";

      return {
        _id: result?._id || pt._id,
        patientTest: pt,
        createdAt: (result as any)?.createdAt || (pt as any)?.createdAt,
        reportedBy: result?.reportedBy || null, // ✅ consistent key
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
      .populate('reportedBy', 'name role email') // ✅ updated
      .lean();

    return results.map((report) => {
      const hasTestResult = (report.parameters || []).length > 0;
      const hasRemarks = !!report.doctorRemarks;

      let computedStatus = "pending";
      if (hasTestResult && hasRemarks) computedStatus = "approved";
      else if (hasTestResult) computedStatus = "completed";
      else computedStatus = "in-progress";

      return {
        ...report,
        status: computedStatus,
      };
    });
  }
}

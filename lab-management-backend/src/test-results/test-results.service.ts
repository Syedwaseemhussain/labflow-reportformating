import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { NotFoundException } from "@nestjs/common";
import { TestResult, TestResultDocument } from './schemas/test-result.schema';
import { UpdateDoctorRemarksDto } from './dto/update-doctor-remarks.dto';


@Injectable()
export class TestResultsService {
  constructor(
    @InjectModel(TestResult.name)
    private readonly resultModel: Model<TestResultDocument>,
  ) {}

  async create(data: any, user: any): Promise<TestResult> {
    const result = new this.resultModel({
      ...data,
      lab: user.labId,
      createdBy: user._id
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
          { path: 'test', select: 'testName domain testCategory' },
        ],
      })
      .populate('reportedBy', 'doctorName')
      .lean();
  }





  async updateDoctorRemarks(patientTestId: string, dto: UpdateDoctorRemarksDto, user: any) {
    const result = await this.resultModel.findOneAndUpdate(
      { patientTest: patientTestId, lab: user.labId },
      { doctorRemarks: dto.doctorRemarks,
         reportedBy: dto.reportedBy,
      },

      { new: true }
    );

    if (!result) {
      throw new NotFoundException('Test result not found.');
    }

    return result;
  }


    async getAllReports(labId: string) {
      return this.resultModel
        .find({ lab: labId })
        .populate({
          path: 'patientTest',
          populate: [
            { path: 'patient', select: 'fullName patientId' },
            { path: 'test', select: 'testName testCategory' },
          ],
        })
        .populate('reportedBy', 'doctorName')
        .lean();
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



}

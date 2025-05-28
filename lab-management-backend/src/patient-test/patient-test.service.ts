import { Injectable, BadRequestException, Query, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PatientTest, PatientTestDocument } from './schemas/patient-test.schema';
import { CreatePatientTestDto } from './dto/create-patient-test.dto';
import { Doctor, DoctorDocument } from '@/doctors/schemas/doctor.schema';
import { TestResult, TestResultDocument } from '@/test-results/schemas/test-result.schema';

@Injectable()
export class PatientTestService {
  constructor(
    @InjectModel(PatientTest.name)
     private readonly testModel: Model<PatientTestDocument>,

    @InjectModel(TestResult.name)
        private readonly resultModel: Model<TestResultDocument>,

    @InjectModel(Doctor.name)
        private readonly doctorModel: Model<DoctorDocument>,
  ) {}

  private calculateCommission(price: number, commissionRate: number = 15): number {
    return (price * commissionRate) / 100;
  }


  async create(testDto: CreatePatientTestDto): Promise<PatientTest> {
      const visitDate = testDto.visitDate ? new Date(testDto.visitDate) : new Date();
    const alreadyExists = await this.testModel.findOne({
      lab: testDto.lab,
      patient: testDto.patient,
      testId: testDto.testId,
      visitDate: testDto.visitDate,
    });

    if (alreadyExists) {
      throw new BadRequestException('This test is already assigned to the patient.');
    }

    const newTest = await this.testModel.create({
      ...testDto,
      visitDate : visitDate,
        referredDoctorId: testDto.referredDoctorId || null,
        //referredByDoctor: testDto.referredByDoctor || null,
    });

    if (testDto.referredDoctorId) {
      const doctor = await this.doctorModel.findById(testDto.referredDoctorId);

      if (doctor) {
        const commissionEarned = this.calculateCommission(newTest.price, doctor.commission || 15);

        await this.doctorModel.findByIdAndUpdate(
          testDto.referredDoctorId,
          {
            $push: {
              patients: {
                patient: newTest.patient,
                test: newTest.test,
                visitDate: newTest.visitDate,
                commissionEarned,
              },
            },
          }
        );
      }
    }

    // ✅ This final safe return
    return newTest;
  }



  async getTestsByPatient(patientId: string): Promise<PatientTest[]> {
    return this.testModel
      .find({ patient: patientId })
      .populate({ path: 'test', model: 'LabTest' })     // ✅ explicitly say it's LabTest model
      .populate('patient')
      .exec();
  }

  async getTestsByLab(labId: string, startDate?: string, endDate?: string): Promise<PatientTest[]> {
    try {
      const query: any = { lab: labId };

      // Date Filters
      if (startDate && endDate) {
        query.visitDate = {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        };
      }

      const result = await this.testModel
        .find(query)
        .populate('test')
        .populate('patient')
        .exec();

      return result;
    } catch (err) {
      console.error("❌ getTestsByLab Error:", err);
      throw new Error("Server crash in getTestsByLab");
    }
  }


  async updateStatus(id: string, status: string, labId: string) {
    // Get patient test + test type
    const pt = await this.testModel.findOne({ _id: id, lab: labId }).populate('test');
    if (!pt) throw new NotFoundException('Patient test not found');

    const testType = (pt.test as any)?.testType?.toLowerCase() || "pathology";

    // Pathology: check parameters
    if (
      testType === "pathology" &&
      (status === "completed" || status === "approved")
    ) {
      const testResult = await this.resultModel.findOne({ patientTest: id, lab: labId });
      const hasFilledParams = (testResult?.parameters || []).some(
        (p: any) => p.value !== undefined && String(p.value).trim() !== ""
      );
      if (!hasFilledParams) {
        throw new BadRequestException("At least one parameter value required before completing the test.");
      }
    }

    // Radiology: check attachments
    if (
      testType === "radiology" &&
      (status === "completed" || status === "approved")
    ) {
      const testResult = await this.resultModel.findOne({ patientTest: id, lab: labId });
      if (!testResult?.attachments?.length) {
        throw new BadRequestException("At least one scan/image required before completing the radiology test.");
      }
    }

    // Status update
    return this.testModel.findOneAndUpdate(
      { _id: id, lab: labId },
      { $set: { status } },
      { new: true }
    );
  }




}

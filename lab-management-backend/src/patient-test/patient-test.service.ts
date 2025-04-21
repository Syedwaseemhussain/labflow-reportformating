import { Injectable, BadRequestException, Query } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PatientTest, PatientTestDocument } from './schemas/patient-test.schema';
import { CreatePatientTestDto } from './dto/create-patient-test.dto';

@Injectable()
export class PatientTestService {
  constructor(
    @InjectModel(PatientTest.name)
    private readonly testModel: Model<PatientTestDocument>,
  ) {}

  async create(testDto: CreatePatientTestDto): Promise<PatientTest> {
    const visitDate = testDto.visitDate || new Date().toDateString();
    const alreadyExists = await this.testModel.findOne({
      lab: testDto.lab,
      patient: testDto.patient,
      test: testDto.test,
      visitDate,

    });

    if (alreadyExists) {
      throw new BadRequestException('This test is already assigned to the patient.');
    }

        return this.testModel.create({
            ...testDto,
            visitDate,
        });
  }


  async getTestsByPatient(patientId: string): Promise<PatientTest[]> {
    return this.testModel
      .find({ patient: patientId })
      .populate('test')
      .populate('patient')
      .exec();
  }

  async getTestsByLab(labId: string): Promise<PatientTest[]> {
    return this.testModel
      .find({ lab: labId })
      .populate('patient')
      .exec();
  }
}

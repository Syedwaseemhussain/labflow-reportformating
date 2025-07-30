import { Injectable, BadRequestException, NotFoundException, Type } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model , Types} from 'mongoose';
import { PatientTest, PatientTestDocument } from './schemas/patient-test.schema';
import { CreatePatientTestDto } from './dto/create-patient-test.dto';
import { Doctor, DoctorDocument } from '@modules/doctors/schemas/doctor.schema';
import { TestResult, TestResultDocument } from '@modules/laboratories/test-results/schemas/test-result.schema';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
dayjs.extend(utc);
dayjs.extend(timezone);


const LAB_TIMEZONE = 'Asia/Karachi';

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
      visitDate: visitDate,
    });

    if (alreadyExists) {
      throw new BadRequestException('This test is already assigned to the patient.');
    }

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
        status: testDto.status ?? "pending",
        sampleStatus: testDto.sampleStatus ?? "pending",
    });

    // 🔐 Validate doctor lab ownership before updating referrals
    if (testDto.referredDoctorId) {
      const doctor = await this.doctorModel.findOne({
        _id: new Types.ObjectId(testDto.referredDoctorId),
        labId: new Types.ObjectId(labId),
      });

      if (doctor) {
        const commissionEarned = this.calculateCommission(newTest.price, doctor.commission || 15);

        await this.doctorModel.findByIdAndUpdate(
          testDto.referredDoctorId,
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

  /**
   * ✅ Get tests for the current lab, filtered optionally by date
   */
  async getTestsByLab(labId: string, startDate?: string, endDate?: string): Promise<PatientTest[]> {
    try {
      const query: any = { lab: new Types.ObjectId(labId)  };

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
      console.error('❌ getTestsByLab Error:', err);
      throw new Error('Server crash in getTestsByLab');
    }
  }

  /**
   * ✅ Update test status securely under current lab
   */
  async updateStatus(id: string, status: string, labId: string, printedOnly?: boolean) {
    const pt = await this.testModel.findOne({ _id:  new Types.ObjectId(id), lab: new Types.ObjectId(labId) }).populate('test');
    if (!pt) throw new NotFoundException('Patient test not found');

    const testType = (pt.test as any)?.testType?.toLowerCase() || 'pathology';

    // 🔎 Pathology: check parameter values
    if (
      testType === 'pathology' &&
      (status === 'completed' || status === 'approved')
    ) {
      const testResult = await this.resultModel.findOne({ patientTest: new Types.ObjectId(id), lab: new Types.ObjectId(labId) });
      const hasFilledParams = (testResult?.parameters || []).some(
       (p) => typeof p.value !== 'undefined' && String(p.value).trim() !== ''
      );
      if (!hasFilledParams) {
        throw new BadRequestException(
          'At least one parameter value required before completing the test.'
        );
      }
    }

    // 🖼 Radiology: check for attachments
    if (
      testType === 'radiology' &&
      (status === 'completed' || status === 'approved') &&
      !printedOnly // ✅ allow bypass if printed copy was handed over

    ) {
      const testResult = await this.resultModel.findOne({ patientTest: new Types.ObjectId(id), lab: new Types.ObjectId(labId) });
      if (!testResult?.attachments?.length) {
        throw new BadRequestException(
          'At least one scan/image required before completing the radiology test.'
        );
      }
    }

    // ✅ Update status
    return this.testModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), lab: new Types.ObjectId(labId) },
      { $set: { status } },
      { new: true }
    );
  }

  async getPaginatedTestsByLab(
    labId: string,
    filters: { startDate, endDate, status, search },
    page, limit,
  ) {
    const query: any = {
      lab: new Types.ObjectId(labId),
    };

     if (filters.startDate && filters.endDate) {
        // Create start of day in local time
        const start = new Date(filters.startDate);
        start.setHours(0, 0, 0, 0);

        // Create end of day in local time
        const end = new Date(filters.endDate);
        end.setHours(23, 59, 59, 999);

        query.visitDate = {
          $gte: start,
          $lte: end,
        };
      }

    if (filters.status && filters.status !== "all") {
      query.status = filters.status;
    }

    // Optional: implement search
    if (filters.search) {
      query.$or = [
        { "patient.fullName": { $regex: filters.search, $options: "i" } },
        { "test.testName": { $regex: filters.search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.testModel
        .find(query)
        .populate("test")
        .populate("patient")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      this.testModel.countDocuments(query),
    ]);

    return {
      data,
      total,
      page,
      pageSize: limit,
    };
  }

}

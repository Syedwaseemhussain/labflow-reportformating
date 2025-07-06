import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Doctor, DoctorDocument } from './schemas/doctor.schema';
import { CreateDoctorDto } from './dto/create-doctor.dto';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { AddDoctorPaymentDto } from './dto/add-doctor-payment.dto';

@Injectable()
export class DoctorsService {
  constructor(
    @InjectModel(Doctor.name)
    private readonly doctorModel: Model<DoctorDocument>,

    @InjectModel(PatientTest.name)
    private readonly patientTestModel: Model<PatientTestDocument>,
  ) {}

  private normalizeName(name: string): string {
    return name.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  async create(createDoctorDto: CreateDoctorDto, user: any): Promise<Doctor> {
    createDoctorDto.normalizedFullName = this.normalizeName(createDoctorDto.doctorName);

    const doctorExists = await this.doctorModel.findOne({
      labId: new Types.ObjectId(user.labId),
      mobile_number: createDoctorDto.mobile_number,
      normalizedFullName: createDoctorDto.normalizedFullName,
    });

    if (doctorExists) {
      throw new BadRequestException('A doctor with the same name and contact already exists.');
    }

    const count = await this.doctorModel.countDocuments({ labId: new Types.ObjectId(user.labId) });
    const padded = (count + 1).toString().padStart(3, '0');
    const doctorId = `${user.labShortCode}-DR-${padded}`;

    return this.doctorModel.create({
      ...createDoctorDto,
      doctorId,
      labId: new Types.ObjectId(user.labId),
      labShortCode: user.labShortCode,
      commission: createDoctorDto.commission || 0,
      totalReferrals: 0,
      totalCommissionEarned: 0,
      totalCommissionPaid: 0,
    });
  }

  async findAll(user: any) {
    const doctors = await this.doctorModel.find({ labId: new Types.ObjectId(user.labId) }).lean();

    return await Promise.all(doctors.map(async (doc) => {
      const referredTests = await this.patientTestModel.find({
        referredDoctorId: doc._id,
        lab: new Types.ObjectId(user.labId),
      });

      const totalReferrals = referredTests.length;
      const totalCommissionEarned = referredTests.reduce((sum, test) => {
        return sum + (test.price * (doc.commission || 0)) / 100;
      }, 0);

      const totalCommissionPaid = doc.totalCommissionPaid ?? 0;
      const pendingAmount = Math.max(0, totalCommissionEarned - totalCommissionPaid);

      return {
        ...doc,
        totalReferrals,
        totalCommissionEarned,
        totalCommissionPaid,
        pendingAmount,
      };
    }));
  }

  async findOne(id: string, user: any, startDate?: string, endDate?: string) {
    const doctor = await this.doctorModel.findOne({ doctorId: id, labId: new Types.ObjectId(user.labId) }).lean();
    if (!doctor) return null;

    const match: any = {
      referredDoctorId: doctor._id,
      lab: new Types.ObjectId(user.labId),
    };

    if (startDate && endDate) {
      match.visitDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    const referredTests = await this.patientTestModel.find(match)
      .populate('patient', 'fullName')
      .populate('test', 'testName price')
      .exec();

    const patients = referredTests.map((ref) => ({
      patient: {
        _id: ref.patient?._id,
        fullName: (ref.patient as any)?.fullName || "N/A",
      },
      test: {
        _id: ref.test?._id,
        testName: (ref.test as any)?.testName || (ref.test as any)?.name || "N/A",
      },
      visitDate: ref.visitDate,
      price: ref.price,
      commissionEarned: (ref.price * (doctor.commission || 0)) / 100,
    }));

    const totalReferrals = patients.length;
    const totalCommissionEarned = patients.reduce((sum, p) => sum + p.commissionEarned, 0);

    return {
      ...doctor,
      totalReferrals,
      totalCommissionEarned,
      totalCommissionPaid: doctor.totalCommissionPaid ?? 0,
      patients,
    };
  }

  async deleteById(id: string, user: any): Promise<{ message: string }> {
    const result = await this.doctorModel.findOneAndDelete(
         { _id: new Types.ObjectId(id), labId: new Types.ObjectId(user.labId) },
        );
    if (!result) throw new NotFoundException('Doctor not found');
    return { message: 'Doctor deleted successfully' };
  }

  async update(id: string, updateDoctorDto: Partial<CreateDoctorDto>, user: any): Promise<Doctor> {
    if (updateDoctorDto.doctorName) {
      updateDoctorDto.normalizedFullName = this.normalizeName(updateDoctorDto.doctorName);
    }

    const updated = await this.doctorModel.findOneAndUpdate(
       { _id: new Types.ObjectId(id), labId: new Types.ObjectId(user.labId) },
      updateDoctorDto,
      { new: true },
    );

    if (!updated) throw new NotFoundException('Doctor not found');

    return updated;
  }

  async addPayment(paymentDto: AddDoctorPaymentDto, user: any) {
    const { doctorId, amount, paymentMethod, notes } = paymentDto;

    const doctor = await this.doctorModel.findOne({
        doctorId, labId: new Types.ObjectId(user.labId) }
        );
    if (!doctor) {
      throw new NotFoundException('Doctor not found');
    }

    const payment = {
      paymentId: new Types.ObjectId().toString(),
      testName: "Commission Payment",
      date: new Date(),
      amount,
      paymentMethod,
      notes,
    };

    doctor.payments.push(payment);
    doctor.totalCommissionPaid = (doctor.totalCommissionPaid || 0) + amount;

    await doctor.save();

    return { message: 'Payment added successfully' };
  }

  async getDoctorReferrals(user: any, startDate?: string, endDate?: string) {
    const doctors = await this.doctorModel.find({ labId: new Types.ObjectId(user.labId), }).lean();

    return await Promise.all(doctors.map(async (doc) => {
      const match: any = {
        referredDoctorId: doc._id,
        lab: new Types.ObjectId(user.labId),
      };

      if (startDate && endDate) {
        match.visitDate = {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        };
      }

      const referredTests = await this.patientTestModel.find(match);

      const totalReferrals = referredTests.length;
      const totalCommissionEarned = referredTests.reduce((sum, test) => {
        return sum + ((test.price || 0) * (doc.commission || 0)) / 100;
      }, 0);

      const totalCommissionPaid = doc.totalCommissionPaid ?? 0;
      const pendingAmount = Math.max(0, totalCommissionEarned - totalCommissionPaid);

      return {
        doctorId: doc.doctorId,
        doctorName: doc.doctorName,
        totalReferrals,
        totalCommissionEarned,
        totalCommissionPaid,
        pendingAmount,
      };
    }));
  }

}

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
  ) { }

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
    const doctor = await this.doctorModel.findOne({
      doctorId: id,
      labId: new Types.ObjectId(user.labId),
    }).lean();

    if (!doctor) return null;

    // Build date filter
    const dateFilter: any = {};
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999); // Include entire end date
      dateFilter.$gte = start;
      dateFilter.$lte = end;
    }

    // Build match stage for aggregation
    const referralMatch: any = {
      referredDoctorId: doctor._id,
      lab: new Types.ObjectId(user.labId),
    };

    if (startDate && endDate) {
      referralMatch.visitDate = dateFilter;
    }

    // Optimized aggregation pipeline
    const referredTests = await this.patientTestModel.aggregate([
      { $match: referralMatch },
      {
        $lookup: {
          from: "patients",
          localField: "patient",
          foreignField: "_id",
          as: "patient",
          pipeline: [{ $project: { fullName: 1 } }] // Only get needed fields
        },
      },
      {
        $lookup: {
          from: "labtests",
          localField: "test",
          foreignField: "_id",
          as: "test",
          pipeline: [{ $project: { testName: 1, price: 1 } }] // Only get needed fields
        },
      },
      { $unwind: { path: "$patient", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$test", preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          commissionEarned: {
            $divide: [
              { $multiply: ["$price", doctor.commission || 0] },
              100
            ]
          },
          patientName: { $ifNull: ["$patient.fullName", "N/A"] },
          testName: { $ifNull: ["$test.testName", "N/A"] }
        }
      },
      {
        $project: {
          visitDate: 1,
          price: 1,
          commissionEarned: 1,
          patient: {
            _id: "$patient._id",
            fullName: "$patientName"
          },
          test: {
            _id: "$test._id",
            testName: "$testName",
            price: "$test.price"
          }
        }
      }
    ]);

    // Calculate totals
    const totalReferrals = referredTests.length;
    const totalCommissionEarned = referredTests.reduce(
      (sum, t) => sum + (t.commissionEarned || 0),
      0
    );

    // Filter payments by date range if provided
    let filteredPayments = doctor.payments || [];
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);

      filteredPayments = filteredPayments.filter(
        (p) =>
          p.date &&
          new Date(p.date) >= start &&
          new Date(p.date) <= end
      );
    }

    const totalCommissionPaid = filteredPayments.reduce(
      (sum, p) => sum + (p.amount || 0),
      0
    );

    // Final response
    return {
      ...doctor,
      totalReferrals,
      totalCommissionEarned,
      totalCommissionPaid,
      patients: referredTests,
      payments: filteredPayments,
      pendingAmount: Math.max(0, totalCommissionEarned - totalCommissionPaid),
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
      doctorId, labId: new Types.ObjectId(user.labId)
    }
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

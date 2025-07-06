import { Injectable, BadRequestException,NotFoundException, Get, Param } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Patient, PatientDocument } from './schemas/patient.schema';
import { Model, Types } from 'mongoose';
import { CreatePatientDto } from './dto/create-patient.dto';
import { UpdatePatientDto } from './dto/update-patient.dto';
import { User, UserDocument } from '@/modules/user-management/users/schemas/user.schema';
import { hash } from 'bcrypt';
import { randomBytes } from 'crypto';





@Injectable()
export class PatientService {
  constructor(
    @InjectModel(Patient.name)
    private patientModel: Model<PatientDocument>,
    ) {}

  // ✅ normalization function inside class
  private normalizeName(name: string): string {
    return name.trim().toLowerCase().replace(/\s+/g, ' ');
  }

  async create(data: CreatePatientDto, labId: string) {
    data.normalizedFullName = this.normalizeName(data.fullName);

    // ✅ Handle child: no CNIC, check duplicates by parentCnic + name
    if (data.isChild) {
      data.cnic = undefined;

      const childExists = await this.patientModel.findOne({
        labId: new Types.ObjectId(labId),
        parentCnic: data.parentCnic,
        normalizedFullName: data.normalizedFullName,
      });

      if (childExists) {
        throw new BadRequestException(
          'A child with the same name already exists under this parent.'
        );
      }
    }

    // ✅ Handle adult: check duplicate CNIC
    if (!data.isChild) {
      const queryConditions: any[] = [];
      if (data.cnic) queryConditions.push({ cnic: data.cnic });

      if (queryConditions.length > 0) {
        const existing = await this.patientModel.findOne({
          labId: new Types.ObjectId(labId),
          $or: queryConditions,
        });

        if (existing) {
          throw new BadRequestException(
            'Patient with this CNIC already exists.'
          );
        }
      }
    }
    // ✅ Save patient
      const patient = await this.patientModel.create({
        ...data,
        labId: new Types.ObjectId(labId),

      });

    // ✅ Return patient
    return {
      patient,
      labId: patient.labId,
    };
  }

  async getByLabId(labId: string) {
    return this.patientModel.find({ labId: new Types.ObjectId(labId) });
  }

  async findByCnicAndLab(cnic: string, labId: string) {
    return this.patientModel.findOne({ cnic, labId: new Types.ObjectId(labId) });
  }

  async searchPatientByAny(query: string, labId: string) {
    const regex = new RegExp(query, 'i');

    return this.patientModel
      .find({
        labId: new Types.ObjectId(labId),
        $or: [
          { fullName: regex },
          { contactNumber: regex },
          { cnic: regex },
          { patientId: regex },
        ],
      })
      .sort({ createdAt: -1 });
  }

  async suggestPatients(query: string, labId: string) {
    const regex = new RegExp(query, 'i'); // case-insensitive partial match
    return this.patientModel
      .find({
        labId: new Types.ObjectId(labId),
        $or: [
          { fullName: regex },
          { cnic: regex },
          { contactNumber: regex },
          { patientId: regex },
        ],
      })
      .limit(10)
      .exec();
  }

async findByPatientId(id: string, labId: string) {
  if (Types.ObjectId.isValid(id)) {
    const byObjectId = await this.patientModel.findOne({
        _id: new Types.ObjectId(id),
        labId: new Types.ObjectId(labId)
    });
    if (byObjectId) return byObjectId;
  }
  return this.patientModel.findOne({ patientId: id, labId: new Types.ObjectId(labId) });
}


async updatePatient(id: string, dto: UpdatePatientDto, labId: string) {
  // Normalize name every time
  if (dto.fullName) {
    dto.normalizedFullName = this.normalizeName(dto.fullName);
  }


  // Handle CNIC/parentCnic logic for child/adult
  if (dto.isChild) {
    dto.cnic = null;
    if (dto.parentCnic) dto.parentCnic = dto.parentCnic.trim();

    // (Optional duplicate check: If fullName or parentCnic changes)
    const duplicate = await this.patientModel.findOne({
      _id: { $ne: new Types.ObjectId(id) },
       labId: new Types.ObjectId(labId),
      parentCnic: dto.parentCnic,
      normalizedFullName: dto.normalizedFullName,
    });
    if (duplicate) {
      throw new BadRequestException(
        'A child with the same name already exists under this parent.'
      );
    }
  } else {
    dto.parentCnic = null;
    if (dto.cnic) dto.cnic = dto.cnic.trim();

    // (Optional duplicate check: If CNIC changes)
    if (dto.cnic) {
      const duplicate = await this.patientModel.findOne({
        _id: { $ne: new Types.ObjectId(id) },
        labId: new Types.ObjectId(labId),
        cnic: dto.cnic,
      });
      if (duplicate) {
        throw new BadRequestException(
          'Patient with this CNIC already exists.'
        );
      }
    }
  }

  // Update operation
  const updated = await this.patientModel.findOneAndUpdate(
    { _id: new Types.ObjectId(id), labId: new Types.ObjectId(labId) },
    { $set: dto },
    { new: true }
  );
  if (!updated) throw new NotFoundException("Patient not found or not your lab");
  return updated;
}



}

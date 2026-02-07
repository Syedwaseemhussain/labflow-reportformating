// lab.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Lab, LabDocument } from './schemas/labs.schema';
import { UpdateLabDto } from './dto/update-lab.dto';
import { Patient, PatientDocument } from '@modules/patients/schemas/patient.schema';
import { User, UserDocument } from '@modules/user-management/users/schemas/user.schema';
import { Invoice, InvoiceDocument } from '@modules/finances/invoices/schemas/invoice.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';


interface OwnerData {
  _id: any;
  name?: string;
  email?: string;
}

interface LabWithPopulatedOwner {
  _id: any;
  name: string;
  owner: OwnerData | Types.ObjectId;
  email?: string;
  contact?: string;
  address?: string;
  city?: string;
  plan: string;
  status: string;
  userCount: number;
  patientsCount: number;
  monthlyRevenue: number;
  joinDate: Date;
  expiryDate: Date;
  logoUrl?: string;
  affiliationLogoUrl?: string;

  // ... other lab fields
}

function isPopulatedOwner(obj: any): obj is OwnerData {
  return obj && typeof obj === 'object' && 'name' in obj;
}

@Injectable()
export class LabService {
  constructor(
    @InjectModel(Lab.name) private readonly labModel: Model<LabDocument>,
    @InjectModel(PatientTest.name) private readonly patientTestModel: Model<PatientTestDocument>,
    @InjectModel(Patient.name) private readonly patientModel: Model<PatientDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Invoice.name) private readonly invoiceModel: Model<InvoiceDocument>,
  ) { }

  async getProfile(labId: string): Promise<Lab> {
    const lab = await this.labModel.findById(labId).lean();
    if (!lab) throw new NotFoundException('Lab not found');
    return lab;
  }

  async updateProfile(labId: string, updateData: UpdateLabDto): Promise<Lab> {
    // 1. Immutable fields ko DTO level par hi handle karo
    const IMMUTABLE_FIELDS = ['owner', 'createdAt', '_id'] as const;

    // 2. Class-validator decorators use karo DTO me
    // UpdateLabDto should use @IsOptional() and exclude immutable fields

    // 3. Undefined filtering (Approach B sahi hai)
    const cleanUpdate = Object.fromEntries(
      Object.entries(updateData).filter(([key, value]) => {
        if (IMMUTABLE_FIELDS.includes(key as any)) return false;
        return value !== undefined;
      })
    );

    if (Object.keys(cleanUpdate).length === 0) {
      throw new BadRequestException('No valid fields to update');
    }

    // 4. Optimistic locking (if needed for concurrency)
    const lab = await this.labModel.findOneAndUpdate(
      { _id: labId }, // better than findByIdAndUpdate for complex queries
      { $set: cleanUpdate },
      {
        new: true,
        runValidators: true,
        lean: true
      }
    );

    if (!lab) throw new NotFoundException(`Lab ${labId} not found`);

    return lab;
  }


}

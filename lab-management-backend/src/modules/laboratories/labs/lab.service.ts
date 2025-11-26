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
    const lab = await this.labModel.findByIdAndUpdate(labId, updateData, {
      new: true,
      runValidators: true,
    }).lean();

    if (!lab) throw new NotFoundException('Lab not found');
    return lab;
  }


  
}

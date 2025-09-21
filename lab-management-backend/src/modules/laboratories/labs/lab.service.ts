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


  //------------------------Super Admin Access----------------------

  async getAllLabsForAdmin(
    search: string = '',
    status: string = ''
  ): Promise<any[]> {
    // Build search query
    let query: any = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { contact: { $regex: search, $options: 'i' } }
      ];
    }

    if (status && status !== 'All') {
      query.status = status;
    }

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    // SINGLE OPTIMIZED AGGREGATION PIPELINE
    const labsWithStats = await this.labModel.aggregate([
      // Match labs based on query
      { $match: query },

      // Lookup owner information
      {
        $lookup: {
          from: 'users',
          localField: 'owner',
          foreignField: '_id',
          as: 'ownerData'
        }
      },
      { $unwind: { path: '$ownerData', preserveNullAndEmptyArrays: true } },

      // Lookup user count
      {
        $lookup: {
          from: 'users',
          let: { labId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$lab', '$$labId'] } } },
            { $count: 'count' }
          ],
          as: 'userCountData'
        }
      },

      // Lookup patient count
      {
        $lookup: {
          from: 'patients',
          let: { labId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$labId', '$$labId'] } } },
            { $count: 'count' }
          ],
          as: 'patientCountData'
        }
      },

      // Lookup tests this month
      {
        $lookup: {
          from: 'patienttests',
          let: { labId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$lab', '$$labId'] },
                    { $gte: ['$createdAt', startOfMonth] }
                  ]
                }
              }
            },
            { $count: 'count' }
          ],
          as: 'testsThisMonthData'
        }
      },

      // Lookup monthly revenue
      {
        $lookup: {
          from: 'invoices',
          let: { labId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$labId', '$$labId'] },
                    { $eq: ['$paymentStatus', 'Paid'] },
                    { $gte: ['$createdAt', startOfMonth] }
                  ]
                }
              }
            },
            { $group: { _id: null, total: { $sum: '$paidAmount' } } }
          ],
          as: 'revenueData'
        }
      },

      // Project final fields
      {
        $project: {
          id: { $toString: '$_id' },
          name: 1,
          owner: { $ifNull: ['$ownerData.name', 'Not specified'] },
          ownerEmail: { $ifNull: ['$ownerData.email', ''] },
          email: 1,
          phone: '$contact',
          address: { $concat: [{ $ifNull: ['$address', ''] }, ', ', { $ifNull: ['$city', ''] }] },
          plan: 1,
          status: 1,
          userCount: { $arrayElemAt: ['$userCountData.count', 0] },
          patientsCount: { $arrayElemAt: ['$patientCountData.count', 0] },
          testsThisMonth: { $arrayElemAt: ['$testsThisMonthData.count', 0] },
          monthlyRevenue: { $arrayElemAt: ['$revenueData.total', 0] },
          joinDate: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$joinDate'
            }
          },
          expiryDate: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$expiryDate'
            }
          },
          logo: { $ifNull: ['$logoUrl', '/placeholder.svg'] }
        }
      },

      // Sort by creation date
      { $sort: { createdAt: -1 } }
    ]);

    // Replace null values with 0
    const finalResults = labsWithStats.map(lab => ({
      ...lab,
      userCount: lab.userCount || 0,
      patientsCount: lab.patientsCount || 0,
      testsThisMonth: lab.testsThisMonth || 0,
      monthlyRevenue: lab.monthlyRevenue || 0,
      joinDate: lab.joinDate || null,
      expiryDate: lab.expiryDate || null
    }));

    return finalResults;
  }

  async getLabStatsForAdmin(): Promise<{
    totalLabs: number;
    activeLabs: number;
    suspendedLabs: number;
    totalRevenue: number;
  }> {
    const totalLabs = await this.labModel.countDocuments();
    const activeLabs = await this.labModel.countDocuments({ status: 'Active' });
    const suspendedLabs = await this.labModel.countDocuments({ status: 'Suspended' });

    // For revenue, you might need to query a different collection
    const totalRevenue = await this.labModel.aggregate([
      { $group: { _id: null, total: { $sum: '$monthlyRevenue' } } }
    ]);

    return {
      totalLabs,
      activeLabs,
      suspendedLabs,
      totalRevenue: totalRevenue[0]?.total || 0
    };
  }

  //  update Lab method
  async updateLab(id: string, updates: any): Promise<any> {
    // Validate status if provided
    if (updates.status) {
      const validStatuses = ['Active', 'Suspended', 'Inactive'];
      if (!validStatuses.includes(updates.status)) {
        throw new BadRequestException('Invalid status value');
      }
    }

    // Validate plan if provided
    if (updates.plan) {
      const validPlans = ['Trial', 'Basic', 'Standard', 'Premium'];
      if (!validPlans.includes(updates.plan)) {
        throw new BadRequestException('Invalid plan value');
      }
    }

    // Convert expiryDate to Date object if provided
    if (updates.expiryDate) {
      updates.expiryDate = new Date(updates.expiryDate);
    }

    const lab = await this.labModel.findByIdAndUpdate(
      id,
      updates,
      { new: true, runValidators: true }
    ).lean();

    if (!lab) throw new NotFoundException('Lab not found');

    return {
      id: lab._id.toString(),
      ...updates,
      message: 'Lab updated successfully'
    };
  }

  async deleteLab(id: string): Promise<{ message: string }> {
    const result = await this.labModel.findByIdAndDelete(id);
    if (!result) throw new NotFoundException('Lab not found');

    return { message: 'Lab deleted successfully' };
  }
}

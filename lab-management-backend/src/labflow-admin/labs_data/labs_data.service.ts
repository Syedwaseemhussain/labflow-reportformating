import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Lab, LabDocument } from '@/modules/laboratories/labs/schemas/labs.schema';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { generateSmartShortCode } from '@shared/common/utils/generateShortCode';

import { CreateLabDTO } from './dto/create-lab.dto';
import { User, UserDocument } from '@/modules/user-management/users/schemas/user.schema';
import { Role, RoleDocument } from '@/modules/user-management/roles/schemas/role.schema';
import { LabSettings, LabSettingsDocument } from '@/modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { Billing, BillingDocument } from '../labflow-billing/schema/billing.schema';
import { RolesService } from '@/modules/user-management/roles/roles.service';
import { calculateNextBillingDate, generateInvoiceNumber } from '@/shared/common/utils/helpers';
import { PLAN_PRICES, BillingPlan, BillingStatus } from '../labflow-billing/enums/billing.enums';

@Injectable()
export class LabsDataService {

  constructor(
    @InjectModel(Lab.name)
    private readonly labModel: Model<LabDocument>,

    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,

    @InjectModel(Role.name)
    private readonly roleModel: Model<RoleDocument>,

    @InjectModel(LabSettings.name)
    private readonly labSettingsModel: Model<LabSettingsDocument>,

    @InjectModel(Billing.name, 'labflow_admin')
    private billingModel: Model<BillingDocument>,

    private readonly rolesService: RolesService,
  ) { }


  async create(createUserDto: CreateLabDTO): Promise<User> {

    const {
      name, email, password, mobile, labName, departments,
      plan, billingCycle, status, trialEndsAt,
      discountType, discountValue, discountReason, discountCode
    } = createUserDto;

    // Check for existing user
    const existing = await this.userModel.findOne({ email });
    if (existing) throw new ConflictException('Email already registered');

    // Generate Lab short code
    const shortCode = await generateSmartShortCode(createUserDto.labName, this.labModel);
    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
    const uniqueId = `LAB-${Date.now().toString(36).toUpperCase()}`;

    // Base price from enum list
    const planPrice = PLAN_PRICES[plan] ?? 0;

    // Calculate discount (if any)
    const discountAmount =
      discountType === 'percentage'
        ? (planPrice * (discountValue ?? 0)) / 100
        : discountValue ?? 0;

    // Final payable amount
    const amount = Math.max(planPrice - discountAmount, 0);

    // 1. Create User
    const createdUser = new this.userModel({
      name,
      email,
      password: hashedPassword,
      mobile,
      isPrimary: true,
      status: BillingStatus.ACTIVE,
    });

    // 2. Create Lab
    const lab = await this.labModel.create({
      name: labName,
      uniqueId,
      logoUrl: null,
      shortCode,
      departments,
      joinDate: new Date(),
      owner: createdUser._id,
    });

    // 3. Create LabSettings
    await this.labSettingsModel.create({
      labId: lab._id,
      currency: 'PKR',
      dateFormat: 'DD/MM/YYYY',
      timeFormat: '12hr',
      language: 'en',
      timezone: 'Asia/Karachi',
      themePreference: 'system',
      settingsCompleted: false,
    });

    // Trial logic apply karo ✅

    const isTrial = plan === BillingPlan.TRIAL;
    let nextBillingDate: Date;
    let trialEndDate: Date | undefined = undefined;
    let invoiceNumber: string | null = null;

    if (isTrial) {
      const today = new Date();

      // ✅ If frontend sends a date, validate and use it
      if (trialEndsAt) {
        const parsed = new Date(trialEndsAt);
        if (!isNaN(parsed.getTime())) {
          trialEndDate = parsed;
        } else {
          throw new BadRequestException("Invalid trial end date received");
        }
      } else {
        // ✅ Otherwise set default 7 days
        trialEndDate = new Date(today);
        trialEndDate.setDate(today.getDate() + 7);
      }

      nextBillingDate = trialEndDate;
      invoiceNumber = null; // no invoice for trial
    } else {
      if (!billingCycle) {
        throw new BadRequestException("Billing cycle is required for paid plans");
      }
      nextBillingDate = calculateNextBillingDate(billingCycle);
      // ✅ Invoice generate only for paid plans
      invoiceNumber = await generateInvoiceNumber(this.billingModel);
    }

    // 4. Create Billing info
    await this.billingModel.create({
      lab: lab._id,
      labName,
      plan,
      planPrice,
      amount,
      status,
      billingCycle: plan !== 'Trial' ? billingCycle : undefined,
      nextBillingDate,
      discount:
        discountAmount > 0
          ? {
            type: discountType,
            value: discountAmount,
            reason: discountReason,
            couponCode: discountCode,
          }
          : undefined,
      trialEndsAt: isTrial ? trialEndDate : undefined,
      invoiceNumber,
    });


    // 4. Create Owner Role
    const ownerRole = await this.rolesService.createDefaultOwnerRole(lab.id);

    //  5. User me role & lab set karo, then save
    createdUser.role = ownerRole._id as Types.ObjectId;
    createdUser.lab = lab._id as Types.ObjectId;
    await createdUser.save();

    return createdUser;

  }

  //  update Lab method
  async updateLab(id: string, updates: any): Promise<any> {
    if (!updates || Object.keys(updates).length === 0) {
      throw new BadRequestException('No updates provided');
    }

    // Billing-specific keys
    const billingKeys = ['plan', 'status', 'nextBillingDate', 'expiryDate', 'billingCycle', 'amount'];

    // Track updates separately
    const labUpdates: any = {};
    const billingUpdates: any = {};

    // Separate incoming values
    for (const [key, value] of Object.entries(updates)) {
      if (billingKeys.includes(key)) {
        billingUpdates[key] = value;
      } else {
        labUpdates[key] = value;
      }
    }

    // ✅ Validate plan if included
    if (billingUpdates.plan && !Object.values(BillingPlan).includes(billingUpdates.plan)) {
      throw new BadRequestException(`Invalid plan value: ${billingUpdates.plan}. Valid values: ${Object.values(BillingPlan).join(', ')}`);
    }

    // ✅ Validate billing status if included
    if (billingUpdates.status && !Object.values(BillingStatus).includes(billingUpdates.status)) {
      throw new BadRequestException(`Invalid billing status value: ${billingUpdates.status}. Valid values: ${Object.values(BillingStatus).join(', ')}`);
    }

    // ✅ Parse expiryDate if string
    if (billingUpdates.expiryDate && typeof billingUpdates.expiryDate === 'string') {
      const parsedDate = new Date(billingUpdates.expiryDate);
      if (isNaN(parsedDate.getTime())) {
        throw new BadRequestException('Invalid expiryDate format');
      }
      billingUpdates.expiryDate = parsedDate;
    }

    // Update lab data if relevant fields exist
    let updatedLab: LabDocument | null = null;
    if (Object.keys(labUpdates).length > 0) {
      updatedLab = await this.labModel.findByIdAndUpdate(id, labUpdates, {
        new: true,
        runValidators: true,
        lean: true,
      });

      if (!updatedLab) {
        throw new NotFoundException(`Lab with ID ${id} not found`);
      }
    }

    // Update billing data if relevant fields exist
    let updatedBilling: BillingDocument | null = null;
    if (Object.keys(billingUpdates).length > 0) {
      updatedBilling = await this.billingModel
        .findOneAndUpdate({ lab: id }, billingUpdates, {
          new: true,
          runValidators: true,
        })
        .lean();

      if (!updatedBilling) {
        throw new NotFoundException(`Billing record for lab ${id} not found`);
      }
    }

    return {
      message: 'Updates applied successfully',
      updated: {
        ...(updatedLab ? { lab: updatedLab } : {}),
        ...(updatedBilling ? { billing: updatedBilling } : {}),
      },
    };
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

      // Lookup ALL users and auto-detect owner
      {
        $lookup: {
          from: "users",
          let: { labId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$lab", "$$labId"] } } },
            { $sort: { isPrimary: -1, createdAt: 1 } }, // Primary first, otherwise oldest user
            {
              $project: {
                name: 1,
                email: 1,
                mobile: 1,
                role: 1,
                isPrimary: 1
              }
            }
          ],
          as: "labUsers"
        }
      },
      {
        $addFields: {
          ownerUser: { $arrayElemAt: ["$labUsers", 0] }, // ← The detected owner
          totalUsers: { $size: "$labUsers" }
        }
      },
      {
        $addFields: {
          ownerName: "$ownerUser.name",
          ownerEmail: "$ownerUser.email",
          ownerPhone: "$ownerUser.mobile",
          ownerRole: "$ownerUser.role"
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

      // Lookup billing information
      {
        $lookup: {
          from: 'billings',
          let: { labId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$lab', '$$labId'] }
              }
            }
          ],
          as: 'billingData'
        }
      },
      {
        $unwind: {
          path: '$billingData',
          preserveNullAndEmptyArrays: true
        }
      },

      // Status filter after owner lookup
      ...(status && status !== 'All' ? [{
        $match: {
          'billingData.status': status // ✅ Filter on billing status
        }
      }] : []),

      // Project final fields
      {
        $project: {
          id: { $toString: '$_id' },
          name: 1,
          owner: "$ownerName",
          ownerEmail: "$ownerEmail",
          ownerPhone: "$ownerPhone",
          ownerRole: "$ownerRole",
          shortCode: 1,
          email: 1,
          phone: '$contact',
          address: { $concat: [{ $ifNull: ['$address', ''] }, ', ', { $ifNull: ['$city', ''] }] },
          //plan: 1,
          //status: 1,
          userCount: "$totalUsers",
          patientsCount: { $arrayElemAt: ['$patientCountData.count', 0] },
          testsThisMonth: { $arrayElemAt: ['$testsThisMonthData.count', 0] },
          monthlyRevenue: { $arrayElemAt: ['$revenueData.total', 0] },
          joinDate: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt'
            }
          },
          expiryDate: {
            $cond: [
              {
                $and: [
                  { $ne: ["$billingData", null] },
                  { $ne: ["$billingData.nextBillingDate", null] }
                ]
              },
              {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$billingData.nextBillingDate"
                }
              },
              null
            ]
          },

          isTrialExpired: {
            $cond: [
              {
                $and: [
                  { $eq: ['$billingData.plan', 'Trial'] },
                  { $lt: ['$billingData.trialEndsAt', new Date()] }
                ]
              },
              true,
              false
            ]
          },
          effectiveStatus: {
            $cond: [
              {
                $and: [
                  { $eq: ['$billingData.plan', 'Trial'] },
                  { $lt: ['$billingData.trialEndsAt', new Date()] }
                ]
              },
              'Expired Trial',
              '$billingData.status'
            ]
          },

          logo: { $ifNull: ['$logoUrl', '/placeholder.svg'] },
          plan: '$billingData.plan',
          billingCycle: { $ifNull: ['$billingData.billingCycle', 'Trial'] },
          billingStatus: '$billingData.status',
          nextBillingDate: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$billingData.nextBillingDate'
            }
          },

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
      expiryDate: lab.expiryDate || null,
      plan: lab.plan || 'Trial',
      billingStatus: lab.billingStatus || 'Trial',
      billingCycle: lab.billingCycle || 'Monthly'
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



  async deleteLab(id: string): Promise<{ message: string }> {
    const result = await this.labModel.findByIdAndDelete(id);
    if (!result) throw new NotFoundException('Lab not found');

    return { message: 'Lab deleted successfully' };
  }


}

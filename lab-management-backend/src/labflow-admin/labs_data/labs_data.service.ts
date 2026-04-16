import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Lab, LabDocument } from '@/modules/laboratories/labs/schemas/labs.schema';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { generateSmartShortCode } from '@shared/common/utils/generateShortCode';

dayjs.extend(utc);
dayjs.extend(timezone);

import { CreateLabDTO } from './dto/create-lab.dto';
import { User, UserDocument } from '@/modules/user-management/users/schemas/user.schema';
import { Role, RoleDocument } from '@/modules/user-management/roles/schemas/role.schema';
import { LabSettings, LabSettingsDocument } from '@/modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { Billing, BillingDocument } from '../labflow-billing/schema/billing.schema';
import { RolesService } from '@/modules/user-management/roles/roles.service';
import { calculateNextBillingDate, generateInvoiceNumber } from '@/shared/common/utils/helpers';
import { PLAN_PRICES, BillingPlan, BillingStatus } from '../labflow-billing/enums/billing.enums';
import { AdminAuditService } from '../admin-audit/admin-audit.service';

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
    private readonly auditService: AdminAuditService,

    @InjectConnection()
    private readonly connection: Connection,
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
      status: 'Active',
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

    // Audit log (fire-and-forget)
    this.auditService.log({
      action: 'LAB_CREATED',
      targetType: 'lab',
      targetId: String(lab._id),
      targetName: labName,
      performedBy: 'system',
      performedByName: 'Super Admin',
      details: { plan, ownerEmail: email, shortCode },
    });

    return createdUser;

  }

  //  update Lab method
  async updateLab(id: string, updates: any, adminId?: string, adminName?: string): Promise<any> {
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

    // Audit log for billing/plan changes (fire-and-forget)
    if (Object.keys(billingUpdates).length > 0) {
      const action = billingUpdates.plan ? 'PLAN_CHANGE' : 'BILLING_CHANGE';
      const labDoc = updatedLab || await this.labModel.findById(id).lean();
      this.auditService.log({
        action,
        targetType: 'billing',
        targetId: id,
        targetName: labDoc?.name || id,
        performedBy: adminId || 'system',
        performedByName: adminName || 'Super Admin',
        details: { billingUpdates },
      });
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
    status: string = '',
    sortBy: string = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    page: number = 1,
    limit: number = 20,
  ): Promise<{ data: any[]; total: number; page: number; limit: number; totalPages: number }> {
    // Validate sortBy to prevent arbitrary field injection
    const allowedSortFields = [
      'createdAt', 'name', 'labStatus', 'patientsCount', 'testsThisMonth',
      'reportsThisMonth', 'monthlyRevenue', 'lastLoginAt', 'activeUsersLast24h',
      'userCount', 'storageMB',
    ];
    if (!allowedSortFields.includes(sortBy)) {
      sortBy = 'createdAt';
    }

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
      query.status = status; // Now filters on lab's own status field
    }

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const skip = (Math.max(page, 1) - 1) * limit;

    // Get total count for pagination (lightweight query)
    const total = await this.labModel.countDocuments(query);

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
            { $sort: { isPrimary: -1, createdAt: 1 } },
            {
              $project: {
                name: 1,
                email: 1,
                mobile: 1,
                role: 1,
                isPrimary: 1,
                lastLoginAt: 1,
              }
            }
          ],
          as: "labUsers"
        }
      },
      {
        $addFields: {
          ownerUser: { $arrayElemAt: ["$labUsers", 0] },
          totalUsers: { $size: "$labUsers" },
          lastLoginAt: { $max: "$labUsers.lastLoginAt" },
          activeUsersLast24h: {
            $size: {
              $filter: {
                input: "$labUsers",
                as: "u",
                cond: { $gte: ["$$u.lastLoginAt", new Date(Date.now() - 24 * 60 * 60 * 1000)] }
              }
            }
          },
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

      // Lookup reports (completed test results) this month
      {
        $lookup: {
          from: 'testresults',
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
          as: 'reportsThisMonthData'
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

      // Project final fields
      {
        $project: {
          id: { $toString: '$_id' },
          name: 1,
          labStatus: '$status',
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
          activeUsersLast24h: 1,
          lastLoginAt: 1,
          patientsCount: { $arrayElemAt: ['$patientCountData.count', 0] },
          testsThisMonth: { $arrayElemAt: ['$testsThisMonthData.count', 0] },
          reportsThisMonth: { $arrayElemAt: ['$reportsThisMonthData.count', 0] },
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

      // Dynamic sort + pagination
      { $sort: { [sortBy]: sortOrder === 'asc' ? 1 : -1 } as any },
      { $skip: skip },
      { $limit: limit },
    ]);

    // Replace null values with 0
    const finalResults = labsWithStats.map(lab => ({
      ...lab,
      userCount: lab.userCount || 0,
      activeUsersLast24h: lab.activeUsersLast24h || 0,
      lastLoginAt: lab.lastLoginAt || null,
      patientsCount: lab.patientsCount || 0,
      testsThisMonth: lab.testsThisMonth || 0,
      reportsThisMonth: lab.reportsThisMonth || 0,
      monthlyRevenue: lab.monthlyRevenue || 0,
      joinDate: lab.joinDate || null,
      expiryDate: lab.expiryDate || null,
      plan: lab.plan || 'Trial',
      billingStatus: lab.billingStatus || 'Trial',
      billingCycle: lab.billingCycle || 'Monthly'
    }));

    // Merge lab-usage data from admin DB (cross-DB join in JS)
    try {
      const usageData = await this.billingModel.db
        .collection('lab_usage_stats')
        .find({})
        .project({ labId: 1, totalDocuments: 1, storageMB: 1 })
        .toArray();

      const usageMap = new Map(
        usageData.map((u) => [u.labId.toString(), u]),
      );

      for (const lab of finalResults) {
        const usage = usageMap.get(lab.id);
        lab.totalDocuments = usage?.totalDocuments || 0;
        lab.storageMB = usage?.storageMB || 0;
      }
    } catch {
      // If usage data not available, continue without it
    }

    return {
      data: finalResults,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getLabStatsForAdmin(): Promise<{
    totalLabs: number;
    activeLabs: number;
    suspendedLabs: number;
    inactiveLabs: number;
    totalRevenue: number;
    totalStorageMB: number;
    totalStorageGB: number;
  }> {
    const [totalLabs, activeLabs, suspendedLabs, inactiveLabs] = await Promise.all([
      this.labModel.countDocuments(),
      this.labModel.countDocuments({ status: 'Active' }),
      this.labModel.countDocuments({ status: 'Suspended' }),
      this.labModel.countDocuments({ status: { $in: ['Inactive', 'SubscriptionExpired'] } }),
    ]);

    // Revenue from billing collection
    const revenueResult = await this.billingModel.aggregate([
      { $match: { deletedAt: { $exists: false } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    // Total platform storage from lab_usage_stats
    let totalStorageMB = 0;
    try {
      const storageResult = await this.billingModel.db
        .collection('lab_usage_stats')
        .aggregate([{ $group: { _id: null, total: { $sum: '$storageMB' } } }])
        .toArray();
      totalStorageMB = storageResult[0]?.total || 0;
    } catch {
      // lab_usage_stats may not exist yet
    }

    return {
      totalLabs,
      activeLabs,
      suspendedLabs,
      inactiveLabs,
      totalRevenue: revenueResult[0]?.total || 0,
      totalStorageMB: +totalStorageMB.toFixed(2),
      totalStorageGB: +(totalStorageMB / 1024).toFixed(2),
    };
  }


  async getLabActivity(labId: string): Promise<{
    lastLoginTime: Date | null;
    lastActivityTime: Date | null;
    activeUsersCount: number;
    totalUsersCount: number;
    recentLoginUsers: Array<{ name: string; email: string; lastLoginAt: Date | null }>;
  }> {
    if (!Types.ObjectId.isValid(labId)) {
      throw new BadRequestException('Invalid labId format');
    }
    const labObjectId = new Types.ObjectId(labId);
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    // All user queries in parallel
    const [lastLoginUser, activeUsersCount, totalUsersCount, recentLoginUsers] = await Promise.all([
      // Most recent login across all lab users
      this.userModel
        .findOne({ lab: labObjectId, lastLoginAt: { $exists: true } })
        .sort({ lastLoginAt: -1 })
        .select('lastLoginAt')
        .lean(),

      // Users who logged in within last 24h
      this.userModel.countDocuments({
        lab: labObjectId,
        lastLoginAt: { $gte: twentyFourHoursAgo },
      }),

      // Total users in this lab
      this.userModel.countDocuments({ lab: labObjectId }),

      // Top 5 recent logins
      this.userModel
        .find({ lab: labObjectId, lastLoginAt: { $exists: true } })
        .sort({ lastLoginAt: -1 })
        .limit(5)
        .select('name email lastLoginAt')
        .lean(),
    ]);

    // Last activity: most recent updatedAt across key collections
    // Using raw collection access to avoid circular module imports
    const db = this.connection.db!;
    const lastActivityResults = await Promise.all([
      db.collection('patients')
        .find({ labId: labObjectId })
        .sort({ updatedAt: -1 })
        .limit(1)
        .project({ updatedAt: 1 })
        .toArray(),
      db.collection('invoices')
        .find({ labId: labObjectId })
        .sort({ updatedAt: -1 })
        .limit(1)
        .project({ updatedAt: 1 })
        .toArray(),
      db.collection('testresults')
        .find({ lab: labObjectId })
        .sort({ updatedAt: -1 })
        .limit(1)
        .project({ updatedAt: 1 })
        .toArray(),
    ]);

    // Find the most recent updatedAt across all collections
    const activityDates = lastActivityResults
      .flat()
      .map((doc) => doc.updatedAt as Date)
      .filter(Boolean);

    const lastActivityTime = activityDates.length > 0
      ? new Date(Math.max(...activityDates.map((d) => new Date(d).getTime())))
      : null;

    return {
      lastLoginTime: lastLoginUser?.lastLoginAt || null,
      lastActivityTime,
      activeUsersCount,
      totalUsersCount,
      recentLoginUsers: recentLoginUsers.map((u) => ({
        name: u.name,
        email: u.email,
        lastLoginAt: u.lastLoginAt || null,
      })),
    };
  }


  async getLabStatsByDateRange(
    labId: string,
    startDate: string,
    endDate: string,
    tz: string = 'Asia/Karachi',
  ): Promise<{
    patientsCount: number;
    reportsCount: number;
    testsCount: number;
    invoicesCount: number;
    revenue: number;
  }> {
    if (!Types.ObjectId.isValid(labId)) {
      throw new BadRequestException('Invalid labId format');
    }
    const labObjectId = new Types.ObjectId(labId);
    const start = dayjs.utc(startDate).tz(tz).startOf('day').toDate();
    const end = dayjs.utc(endDate).tz(tz).endOf('day').toDate();

    const db = this.connection.db!;

    const [patientsCount, testsCount, reportsCount, invoiceResult] = await Promise.all([
      db.collection('patients').countDocuments({
        labId: labObjectId,
        createdAt: { $gte: start, $lte: end },
      }),
      db.collection('patienttests').countDocuments({
        lab: labObjectId,
        createdAt: { $gte: start, $lte: end },
      }),
      db.collection('testresults').countDocuments({
        lab: labObjectId,
        createdAt: { $gte: start, $lte: end },
      }),
      db.collection('invoices').aggregate([
        {
          $match: {
            labId: labObjectId,
            createdAt: { $gte: start, $lte: end },
          },
        },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            revenue: { $sum: '$paidAmount' },
          },
        },
      ]).toArray(),
    ]);

    return {
      patientsCount,
      reportsCount,
      testsCount,
      invoicesCount: invoiceResult[0]?.count || 0,
      revenue: invoiceResult[0]?.revenue || 0,
    };
  }


  async updateLabStatus(
    labId: string,
    newStatus: string,
    reason: string,
    changedBy: string,
    changedByName: string,
  ): Promise<any> {
    const validStatuses = ['Active', 'Suspended', 'Inactive', 'SubscriptionExpired'];
    if (!validStatuses.includes(newStatus)) {
      throw new BadRequestException(
        `Invalid status: ${newStatus}. Valid values: ${validStatuses.join(', ')}`,
      );
    }

    const lab = await this.labModel.findById(labId);
    if (!lab) throw new NotFoundException(`Lab with ID ${labId} not found`);

    const previousStatus = lab.status || 'Active';

    if (previousStatus === newStatus) {
      throw new BadRequestException(`Lab is already in '${newStatus}' status`);
    }

    const updatedLab = await this.labModel.findByIdAndUpdate(
      labId,
      {
        $set: { status: newStatus },
        $push: {
          statusHistory: {
            status: newStatus,
            reason,
            changedBy: new Types.ObjectId(changedBy),
            changedByName,
            changedAt: new Date(),
          },
        },
      },
      { new: true, runValidators: true },
    );

    if (!updatedLab) {
      throw new NotFoundException(`Lab with ID ${labId} not found after update`);
    }

    // Audit log (fire-and-forget)
    this.auditService.log({
      action: 'LAB_STATUS_CHANGE',
      targetType: 'lab',
      targetId: labId,
      targetName: lab.name,
      performedBy: changedBy,
      performedByName: changedByName,
      details: { previousStatus, newStatus },
      reason,
    });

    return {
      message: `Lab status updated from ${previousStatus} to ${newStatus}`,
      lab: {
        id: updatedLab._id,
        name: updatedLab.name,
        status: updatedLab.status,
        previousStatus,
      },
    };
  }

  async deleteLab(id: string, adminId?: string, adminName?: string): Promise<{ message: string }> {
    const lab = await this.labModel.findById(id);
    if (!lab) throw new NotFoundException('Lab not found');

    await this.labModel.findByIdAndDelete(id);

    // Audit log (fire-and-forget)
    this.auditService.log({
      action: 'LAB_DELETED',
      targetType: 'lab',
      targetId: id,
      targetName: lab.name,
      performedBy: adminId || 'system',
      performedByName: adminName || 'Super Admin',
      details: { labName: lab.name, shortCode: lab.shortCode },
    });

    return { message: 'Lab deleted successfully' };
  }


}

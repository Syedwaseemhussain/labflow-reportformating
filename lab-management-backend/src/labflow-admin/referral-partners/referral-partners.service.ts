import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ReferralPartner, ReferralPartnerDocument } from './schemas/referral-partner.schema';
import { PartnerLabAssignment, PartnerLabAssignmentDocument } from './schemas/partner-lab-assignment.schema';
import { CommissionRecord, CommissionRecordDocument } from './schemas/commission-record.schema';
import { Billing, BillingDocument } from '../labflow-billing/schema/billing.schema';
import { CreatePartnerDto } from './dto/create-partner.dto';
import { UpdatePartnerDto } from './dto/update-partner.dto';
import { AssignLabDto } from './dto/assign-lab.dto';

@Injectable()
export class ReferralPartnersService {
  private readonly logger = new Logger(ReferralPartnersService.name);

  constructor(
    @InjectModel(ReferralPartner.name, 'labflow_admin')
    private readonly partnerModel: Model<ReferralPartnerDocument>,

    @InjectModel(PartnerLabAssignment.name, 'labflow_admin')
    private readonly assignmentModel: Model<PartnerLabAssignmentDocument>,

    @InjectModel(CommissionRecord.name, 'labflow_admin')
    private readonly commissionModel: Model<CommissionRecordDocument>,

    @InjectModel(Billing.name, 'labflow_admin')
    private readonly billingModel: Model<BillingDocument>,
  ) {}

  // ─── Partner CRUD ────────────────────────────────────────

  async createPartner(dto: CreatePartnerDto) {
    const existing = await this.partnerModel.findOne({ email: dto.email }).lean();
    if (existing) {
      throw new ConflictException('A partner with this email already exists');
    }

    const partner = await this.partnerModel.create({
      ...dto,
      totalReferrals: 0,
      successfulReferrals: 0,
      totalCommission: 0,
      pendingCommission: 0,
      paidCommission: 0,
      lastActivityAt: new Date(),
    });

    return partner;
  }

  async getAllPartners(search?: string, status?: string) {
    const filter: any = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    if (status && status !== 'All') {
      filter.status = status;
    }

    return this.partnerModel.find(filter).sort({ createdAt: -1 }).lean();
  }

  async getPartnerById(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid partner ID');
    }

    const partner = await this.partnerModel.findById(id).lean();
    if (!partner) throw new NotFoundException('Partner not found');

    return partner;
  }

  async updatePartner(id: string, dto: UpdatePartnerDto) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid partner ID');
    }

    const partner = await this.partnerModel.findByIdAndUpdate(id, dto, {
      new: true,
      runValidators: true,
    }).lean();

    if (!partner) throw new NotFoundException('Partner not found');
    return partner;
  }

  // ─── Lab Assignment ──────────────────────────────────────

  async assignLabToPartner(partnerId: string, dto: AssignLabDto) {
    if (!Types.ObjectId.isValid(partnerId)) {
      throw new BadRequestException('Invalid partner ID');
    }
    if (!Types.ObjectId.isValid(dto.labId)) {
      throw new BadRequestException('Invalid lab ID');
    }

    const partner = await this.partnerModel.findById(partnerId);
    if (!partner) throw new NotFoundException('Partner not found');

    // Check if lab is already assigned to any partner
    const existingAssignment = await this.assignmentModel.findOne({
      labId: new Types.ObjectId(dto.labId),
    }).lean();

    if (existingAssignment) {
      throw new ConflictException('This lab is already assigned to a referral partner');
    }

    // Get lab name from billing record (denormalize)
    const billing = await this.billingModel.findOne({
      lab: new Types.ObjectId(dto.labId),
    }).lean();

    const assignment = await this.assignmentModel.create({
      partnerId: new Types.ObjectId(partnerId),
      labId: new Types.ObjectId(dto.labId),
      labName: (billing as any)?.labName || 'Unknown Lab',
      commissionRate: dto.commissionRate,
      startDate: new Date(dto.startDate),
      endDate: dto.endDate ? new Date(dto.endDate) : null,
      status: 'Active',
    });

    // Increment referral count
    await this.partnerModel.findByIdAndUpdate(partnerId, {
      $inc: { totalReferrals: 1 },
      $set: { lastActivityAt: new Date() },
    });

    return assignment;
  }

  async getPartnerLabs(partnerId: string) {
    if (!Types.ObjectId.isValid(partnerId)) {
      throw new BadRequestException('Invalid partner ID');
    }

    return this.assignmentModel
      .find({ partnerId: new Types.ObjectId(partnerId) })
      .sort({ createdAt: -1 })
      .lean();
  }

  // ─── Commission ──────────────────────────────────────────

  async getPartnerCommissions(partnerId: string, status?: string) {
    if (!Types.ObjectId.isValid(partnerId)) {
      throw new BadRequestException('Invalid partner ID');
    }

    const filter: any = { partnerId: new Types.ObjectId(partnerId) };
    if (status) filter.status = status;

    return this.commissionModel
      .find(filter)
      .sort({ period: -1 })
      .lean();
  }

  async markCommissionPaid(commissionId: string) {
    if (!Types.ObjectId.isValid(commissionId)) {
      throw new BadRequestException('Invalid commission ID');
    }

    const record = await this.commissionModel.findById(commissionId);
    if (!record) throw new NotFoundException('Commission record not found');

    if (record.status === 'Paid') {
      throw new BadRequestException('Commission is already paid');
    }

    record.status = 'Paid';
    record.paidAt = new Date();
    await record.save();

    // Update partner denormalized totals
    await this.recalculatePartnerTotals(record.partnerId.toString());

    return record;
  }

  // ─── Commission Calculation ──────────────────────────────

  async calculateCommissions(period?: string): Promise<{ processed: number; created: number; errors: number }> {
    // Default to previous month if no period specified
    const targetPeriod = period || this.getPreviousMonthPeriod();
    this.logger.log(`Calculating commissions for period: ${targetPeriod}`);

    const [year, month] = targetPeriod.split('-').map(Number);
    const periodStart = new Date(year, month - 1, 1);
    const periodEnd = new Date(year, month, 0, 23, 59, 59, 999);

    // Find active assignments within the period
    const assignments = await this.assignmentModel.find({
      status: 'Active',
      startDate: { $lte: periodEnd },
      $or: [
        { endDate: null },
        { endDate: { $gte: periodStart } },
      ],
    }).lean();

    let created = 0;
    let errors = 0;

    for (const assignment of assignments) {
      try {
        // Get billing amount for the lab
        const billing = await this.billingModel.findOne({
          lab: assignment.labId,
          deletedAt: { $exists: false },
        }).lean();

        const billingAmount = billing?.amount || 0;
        const commissionAmount = +(billingAmount * assignment.commissionRate / 100).toFixed(2);

        // Upsert commission record
        await this.commissionModel.updateOne(
          {
            partnerId: assignment.partnerId,
            labId: assignment.labId,
            period: targetPeriod,
          },
          {
            $set: {
              billingAmount,
              commissionRate: assignment.commissionRate,
              commissionAmount,
              calculatedAt: new Date(),
            },
            $setOnInsert: {
              status: 'Pending',
            },
          },
          { upsert: true },
        );

        created++;
      } catch (error: any) {
        errors++;
        this.logger.error(`Commission calc failed for assignment ${assignment._id}: ${error.message}`);
      }
    }

    // Recalculate totals for all affected partners
    const partnerIds = [...new Set(assignments.map((a) => a.partnerId.toString()))];
    for (const pid of partnerIds) {
      await this.recalculatePartnerTotals(pid);
    }

    // Update successful referrals count
    await this.updateSuccessfulReferrals();

    this.logger.log(`Commission calc done: ${created} processed, ${errors} errors`);
    return { processed: assignments.length, created, errors };
  }

  // ─── Global Stats ────────────────────────────────────────

  async getGlobalStats() {
    const [
      totalPartners,
      activePartners,
      totalReferrals,
      commissionStats,
    ] = await Promise.all([
      this.partnerModel.countDocuments(),
      this.partnerModel.countDocuments({ status: 'Active' }),
      this.assignmentModel.countDocuments(),
      this.commissionModel.aggregate([
        {
          $group: {
            _id: null,
            totalCommission: { $sum: '$commissionAmount' },
            paidCommission: {
              $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, '$commissionAmount', 0] },
            },
            pendingCommission: {
              $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, '$commissionAmount', 0] },
            },
          },
        },
      ]),
    ]);

    const stats = commissionStats[0] || { totalCommission: 0, paidCommission: 0, pendingCommission: 0 };

    return {
      totalPartners,
      activePartners,
      totalReferrals,
      successfulReferrals: await this.assignmentModel.countDocuments({ status: 'Active' }),
      totalCommission: stats.totalCommission,
      paidCommission: stats.paidCommission,
      pendingCommission: stats.pendingCommission,
    };
  }

  // ─── Helpers ─────────────────────────────────────────────

  private async recalculatePartnerTotals(partnerId: string) {
    const result = await this.commissionModel.aggregate([
      { $match: { partnerId: new Types.ObjectId(partnerId) } },
      {
        $group: {
          _id: null,
          totalCommission: { $sum: '$commissionAmount' },
          paidCommission: {
            $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, '$commissionAmount', 0] },
          },
          pendingCommission: {
            $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, '$commissionAmount', 0] },
          },
        },
      },
    ]);

    const totals = result[0] || { totalCommission: 0, paidCommission: 0, pendingCommission: 0 };

    await this.partnerModel.findByIdAndUpdate(partnerId, {
      $set: {
        totalCommission: totals.totalCommission,
        paidCommission: totals.paidCommission,
        pendingCommission: totals.pendingCommission,
      },
    });
  }

  private async updateSuccessfulReferrals() {
    // Count active billing labs per partner
    const partners = await this.partnerModel.find().lean();

    for (const partner of partners) {
      const assignments = await this.assignmentModel
        .find({ partnerId: partner._id, status: 'Active' })
        .lean();

      let successCount = 0;
      for (const a of assignments) {
        const billing = await this.billingModel.findOne({
          lab: a.labId,
          status: { $in: ['Active', 'Paid'] },
          deletedAt: { $exists: false },
        }).lean();
        if (billing) successCount++;
      }

      await this.partnerModel.findByIdAndUpdate(partner._id, {
        $set: { successfulReferrals: successCount },
      });
    }
  }

  private getPreviousMonthPeriod(): string {
    const now = new Date();
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
  }
}

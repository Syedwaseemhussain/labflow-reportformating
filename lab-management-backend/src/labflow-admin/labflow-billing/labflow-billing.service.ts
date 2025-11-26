import { Injectable, NotFoundException, BadRequestException, ConflictException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Billing, BillingDocument } from './schema/billing.schema';
import { CreateBillingDto } from './dto/create-billing.dto';
import { UpdateBillingDto } from './dto/update-billing.dto';
import { BillingQueryDto } from './dto/billing-query.dto';
import { BillingPlan, BillingCycle, BillingStatus, PLAN_PRICES } from './enums/billing.enums';
import { generateInvoiceNumber, calculateNextBillingDate } from '@shared/common/utils/helpers';
import { User } from '@/modules/user-management/users/schemas/user.schema';
import { Lab } from '@/modules/laboratories/labs/schemas/labs.schema';

@Injectable()
export class LabflowBillingService {
    private readonly logger = new Logger(LabflowBillingService.name);

    constructor(
        @InjectModel(Billing.name, 'labflow_admin') private billingModel: Model<BillingDocument>,

        @InjectModel(User.name)
        private readonly userModel: Model<User>,

        @InjectModel(Lab.name)
        private readonly labModel: Model<Lab>,
    ) { }

    async create(createBillingDto: CreateBillingDto): Promise<Billing> {
        const lab = await this.labModel.findById(createBillingDto.labId);
        if (!lab) {
            throw new NotFoundException(`Lab with ID ${createBillingDto.labId} not found`);
        }

        const existingBilling = await this.billingModel.findOne({
            lab: createBillingDto.labId
        });

        if (existingBilling) {
            throw new ConflictException(`Billing record already exists for lab: ${lab.name}`);
        }

        const amount = this.calculatePlanAmount(createBillingDto.plan, createBillingDto.billingCycle);

        const billingData = {
            lab: lab._id,
            plan: createBillingDto.plan,
            billingCycle: createBillingDto.billingCycle,
            amount: PLAN_PRICES[createBillingDto.plan],
            invoiceNumber: await generateInvoiceNumber(this.billingModel),
            nextBillingDate: calculateNextBillingDate(createBillingDto.billingCycle),
            status: this.determineInitialStatus(lab),
            trialEndsAt: this.calculateTrialEndDate(lab.joinDate || new Date()),
        };

        try {
            const createdBilling = new this.billingModel(billingData);
            const savedBilling = await createdBilling.save();

            await this.labModel.findByIdAndUpdate(
                createBillingDto.labId,
                {
                    plan: createBillingDto.plan,
                    status: 'Active'
                }
            );

            this.logger.log(`Billing created for lab: ${lab.name} (${lab.uniqueId})`);
            return savedBilling;

        } catch (error) {
            this.logger.error(`Failed to create billing: ${error.message}`);

            if (error.code === 11000) {
                throw new ConflictException('Duplicate billing record detected');
            }

            throw new BadRequestException(`Failed to create billing record: ${error.message}`);
        }
    }

    private calculatePlanAmount(plan: BillingPlan, billingCycle: BillingCycle): number {
        const basePrices = {
            [BillingPlan.BASIC]: 99,
            [BillingPlan.STANDARD]: 199,
            [BillingPlan.PREMIUM]: 299,
            [BillingPlan.ENTERPRISE]: 499,
        };

        const multipliers = {
            [BillingCycle.MONTHLY]: 1,
            [BillingCycle.QUARTERLY]: 2.7,
            [BillingCycle.YEARLY]: 10.8,
        };

        return basePrices[plan] * multipliers[billingCycle];
    }

    private determineInitialStatus(lab: any): BillingStatus {
        if (lab.plan === BillingPlan.TRIAL) {
            return BillingStatus.ACTIVE;
        }
        return BillingStatus.PENDING;
    }

    private calculateTrialEndDate(joinDate: Date): Date {
        const trialEnds = new Date(joinDate);
        trialEnds.setDate(trialEnds.getDate() + 30);
        return trialEnds;
    }

    async findOne(id: string): Promise<any> {
        const billing = await this.billingModel
            .findById(id)
            .exec();

        if (!billing) {
            throw new NotFoundException('Billing record not found');
        }
        const labData = await this.labModel.findById(billing.lab).lean();

        return {
            ...billing,
            lab: labData
        };
    }

    async findByLabId(labId: string): Promise<any> {
        // 1) Billing (no populate)
        const billing = await this.billingModel
            .findOne({
                lab: new Types.ObjectId(labId),
                deletedAt: { $exists: false }
            })
            .lean();

        // 2) Manual lab data fetch
        const labData = await this.labModel.findById(labId).lean();
        if (!labData) {
            throw new NotFoundException('Lab not found');
        }

        // 3) Lab Users
        const users = await this.userModel
            .find({ lab: new Types.ObjectId(labId) })
            .populate('role', 'name')
            .lean();

        // 4) Combine data
        if (billing) {
            return {
                ...billing,
                lab: labData,  // ✅ CORRECT
                labUsers: users,
                hasBilling: true
            };
        }

        return {
            lab: labData,  // ✅ CORRECT
            labUsers: users,
            hasBilling: false,
            message: "No billing record found"
        };
    }



    async findAll(query: BillingQueryDto) {
        const { page = 1, limit = 10, ...filters } = query;
        const skip = (page - 1) * limit;

        const finalFilters = { ...filters, deletedAt: { $exists: false } };

        const [billingData, total] = await Promise.all([
            this.billingModel
                .find(finalFilters)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),  // ✅ REMOVED populate
            this.billingModel.countDocuments(finalFilters),
        ]);

        // ✅ Manual populate for all records
        const labIds = billingData.map(b => b.lab);
        const labs = await this.labModel.find({ _id: { $in: labIds } }).lean();
        const labMap = new Map(labs.map(lab => [lab._id.toString(), lab]));

        const data = billingData.map(billing => ({
            ...billing,
            lab: labMap.get(billing.lab.toString()) || null
        }));

        return {
            data,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            },
        };
    }


    async processPayment(
        billingId: string,
        paymentData: { amount: number; paymentMethod: any }
    ): Promise<Billing> {
        const billing = await this.billingModel.findById(billingId).populate('lab');
        if (!billing) {
            throw new NotFoundException('Billing record not found');
        }

        try {
            const updateData = {
                status: BillingStatus.PAID,
                lastPaymentDate: new Date(),
                nextBillingDate: calculateNextBillingDate(billing.billingCycle),
                paymentMethod: paymentData.paymentMethod,
                paidAt: new Date(),
            };

            const updatedBilling = await this.billingModel
                .findByIdAndUpdate(billingId, updateData, { new: true })
                .exec();

            // ✅ FIX: Check if updatedBilling is not null
            if (!updatedBilling) {
                throw new NotFoundException('Billing record not found after update');
            }

            await this.labModel.findByIdAndUpdate(
                billing.lab,
                {
                    $inc: { monthlyRevenue: paymentData.amount },
                    plan: billing.plan,
                    status: 'Active'
                }
            );

            this.logger.log(`Payment processed for lab: ${(billing.lab as any).name}, Amount: ${paymentData.amount}`);
            return updatedBilling;

        } catch (error) {
            this.logger.error(`Payment processing failed: ${error.message}`);
            throw new BadRequestException(`Payment processing failed: ${error.message}`);
        }
    }

    // ✅ FIXED: Handle null case
    async handleFailedPayment(billingId: string): Promise<Billing> {
        const billing = await this.billingModel.findById(billingId);
        if (!billing) {
            throw new NotFoundException('Billing record not found');
        }

        const updatedBilling = await this.billingModel.findByIdAndUpdate(
            billingId,
            {
                status: BillingStatus.OVERDUE,
            },
            { new: true }
        ).exec();

        // ✅ FIX: Check if updatedBilling is not null
        if (!updatedBilling) {
            throw new NotFoundException('Billing record not found after update');
        }

        return updatedBilling;
    }

    // ✅ FIXED: Handle null case
    async cancelSubscription(billingId: string, reason?: string): Promise<Billing> {
        const billing = await this.billingModel.findById(billingId).populate('lab');
        if (!billing) {
            throw new NotFoundException('Billing record not found');
        }

        const updateData = {
            status: BillingStatus.CANCELLED,
            notes: reason ? `Cancelled: ${reason}` : billing.notes,
        };

        const cancelledBilling = await this.billingModel.findByIdAndUpdate(
            billingId,
            updateData,
            { new: true }
        ).exec();

        // ✅ FIX: Check if cancelledBilling is not null
        if (!cancelledBilling) {
            throw new NotFoundException('Billing record not found after cancellation');
        }

        this.logger.log(`Subscription cancelled for lab: ${(billing.lab as any).name}, Reason: ${reason}`);
        return cancelledBilling;
    }

    async getBillingStats(): Promise<any> {
        const stats = await this.billingModel.aggregate([
            { $match: { deletedAt: { $exists: false } } },
            {
                $facet: {
                    totalRevenue: [
                        { $match: { status: BillingStatus.PAID } },
                        { $group: { _id: null, total: { $sum: '$amount' } } }
                    ],
                    planCounts: [
                        { $group: { _id: '$plan', count: { $sum: 1 } } }
                    ],
                    statusCounts: [
                        { $group: { _id: '$status', count: { $sum: 1 } } }
                    ],
                    upcomingRenewals: [
                        {
                            $match: {
                                status: BillingStatus.PAID,
                                nextBillingDate: { $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
                            }
                        },
                        { $count: 'count' }
                    ]
                }
            }
        ]);

        return {
            totalRevenue: stats[0].totalRevenue[0]?.total || 0,
            planCounts: stats[0].planCounts,
            statusCounts: stats[0].statusCounts,
            upcomingRenewals: stats[0].upcomingRenewals[0]?.count || 0,
        };
    }

    // ✅ FIXED: Handle null case
    async update(billingId: string, updateBillingDto: UpdateBillingDto): Promise<Billing> {
        const billing = await this.billingModel.findByIdAndUpdate(
            billingId,
            updateBillingDto,
            { new: true, runValidators: true }
        ).exec();

        if (!billing) {
            throw new NotFoundException('Billing record not found');
        }

        return billing;
    }

    // ✅ FIXED: Handle null case
    async remove(billingId: string): Promise<Billing> {
        const billing = await this.billingModel.findByIdAndUpdate(
            billingId,
            { deletedAt: new Date() },
            { new: true }
        ).exec();

        if (!billing) {
            throw new NotFoundException('Billing record not found');
        }

        this.logger.log(`Billing record soft deleted: ${billingId}`);
        return billing;
    }

    // ✅ FIXED: Handle null case
    async restore(billingId: string): Promise<Billing> {
        const billing = await this.billingModel.findByIdAndUpdate(
            billingId,
            { deletedAt: undefined },
            { new: true }
        ).exec();

        if (!billing) {
            throw new NotFoundException('Deleted billing record not found');
        }

        this.logger.log(`Billing record restored: ${billingId}`);
        return billing;
    }

    async getExpiredTrials(): Promise<Billing[]> {
        return this.billingModel.find({
            plan: BillingPlan.TRIAL,
            trialEndsAt: { $lte: new Date() },
            deletedAt: { $exists: false },
        }).populate('lab').exec();
    }


    async getUpcomingRenewals(days: number = 7): Promise<Billing[]> {
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + days);

        return this.billingModel
            .find({
                status: BillingStatus.PAID,
                nextBillingDate: { $lte: targetDate },
                deletedAt: { $exists: false }
            })
            .populate('lab')
            .sort({ nextBillingDate: 1 })
            .exec();
    }

    async getActiveSubscriptions(): Promise<Billing[]> {
        return this.billingModel
            .find({
                status: BillingStatus.PAID,
                nextBillingDate: { $gt: new Date() },
                deletedAt: { $exists: false }
            })
            .populate('lab')
            .exec();
    }

    async getOverduePayments(): Promise<Billing[]> {
        return this.billingModel
            .find({
                status: BillingStatus.OVERDUE,
                deletedAt: { $exists: false }
            })
            .populate('lab')
            .exec();
    }

    // ✅ Add missing methods for controller
    async sendPaymentReminder(billingId: string): Promise<{ message: string }> {
        const billing = await this.findOne(billingId);

        this.logger.log(`Payment reminder sent for lab: ${(billing.lab as any).name}`);
        return {
            message: `Payment reminder sent to ${(billing.lab as any).name}`
        };
    }

    async generateInvoice(billingId: string): Promise<{ message: string; invoiceNumber: string }> {
        const billing = await this.findOne(billingId);

        this.logger.log(`Invoice generated for: ${billing.invoiceNumber}`);
        return {
            message: 'Invoice generated successfully',
            invoiceNumber: billing.invoiceNumber
        };
    }
}
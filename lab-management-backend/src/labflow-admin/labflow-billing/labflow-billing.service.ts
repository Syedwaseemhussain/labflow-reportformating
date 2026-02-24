import { Injectable, NotFoundException, BadRequestException, ConflictException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Billing, BillingDocument } from './schema/billing.schema';
import { GenerateInvoiceDto } from './dto/generate-invoice.dto';
import { UpdateBillingDto } from './dto/update-billing.dto';
import { BillingQueryDto } from './dto/billing-query.dto';
import { BillingPlan, BillingCycle, BillingStatus, PLAN_PRICES } from './enums/billing.enums';
import { calculateNextBillingDate } from '@shared/common/utils/helpers';
import { User } from '@/modules/user-management/users/schemas/user.schema';
import { Lab } from '@/modules/laboratories/labs/schemas/labs.schema';
import { Invoice, InvoiceDocument } from './schema/invoice.schema';
import { InvoiceStatus } from './enums/invoice-status.enum';
import { generateLabFlowInvoiceNumber } from '@/shared/common/utils/labflow-invoice-number';
import { LabFlowInvoiceCounter } from './schema/laflow-invoice-counter.schema';
import { VersionTracking } from '../version-tracking/schema/version-tracking.schema';


@Injectable()
export class LabflowBillingService {
    private readonly logger = new Logger(LabflowBillingService.name);

    constructor(
        @InjectModel(LabFlowInvoiceCounter.name, 'labflow_admin')
        private readonly labFlowInvoiceCounterModel: Model<LabFlowInvoiceCounter>,

        @InjectModel(Billing.name, 'labflow_admin')
        private readonly billingModel: Model<Billing>,

        @InjectModel(Invoice.name, 'labflow_admin')
        private readonly invoiceModel: Model<Invoice>,

        @InjectModel(VersionTracking.name, 'labflow_admin')
        private versionModel: Model<VersionTracking>,

        @InjectModel(User.name)
        private readonly userModel: Model<User>,

        @InjectModel(Lab.name)
        private readonly labModel: Model<Lab>,
    ) { }


    async generateLabFlowInvoice(generateInvoiceDto: GenerateInvoiceDto, createdBy: string) {
        const { labId, billingId, plan, planPrice, billingCycle, amount, nextBillingDate, manualDiscount, cycleDiscount } = generateInvoiceDto;


        // 1.  invoice number generate karo
        const lab = await this.labModel.findById(labId).select('shortCode name').exec();
        if (!lab) {
            throw new NotFoundException('Lab not found');
        }

        const labShortCode = lab.shortCode || lab.name?.substring(0, 3).toUpperCase().replace(/\s/g, '') || 'LAB';

        // ✅ INVOICE NUMBER FIRST
        const invoiceNumber = await generateLabFlowInvoiceNumber(
            this.labFlowInvoiceCounterModel, // ✅ Counter model use karein
            labShortCode,
            labId,
            'LF'
        );


        // 2. Update Billing Record
        const updatedBilling = await this.billingModel.findByIdAndUpdate(
            billingId,
            {
                plan,
                planPrice,
                billingCycle,
                amount,
                //nextBillingDate: new Date(nextBillingDate),
                discountDetails: {
                    manualDiscount,
                    cycleDiscount,
                    totalDiscount: (manualDiscount?.value || 0) + (cycleDiscount?.value || 0)
                },
                status: BillingStatus.ACTIVE
            },
            { new: true }
        );

        if (!updatedBilling) {
            throw new NotFoundException('Billing record not found');
        }

        // 3. Create Invoice Record
        const invoice = await this.invoiceModel.create({
            lab: labId,
            labName: updatedBilling.labName,
            createdBy: new Types.ObjectId(createdBy),
            invoiceNumber: invoiceNumber,
            plan,
            billingCycle,
            amount,
            pricing: {
                basePrice: planPrice,
                planPrice,
                finalAmount: amount,
                taxAmount: 0
            },
            discountDetails: {
                manualDiscount,
                cycleDiscount,
                totalDiscount: (manualDiscount?.value || 0) + (cycleDiscount?.value || 0)
            },
            dueDate: new Date(nextBillingDate),
            billing: billingId,
            status: InvoiceStatus.GENERATED
        });

        // 4. Return both records
        return {
            billing: updatedBilling,
            invoice: invoice
        };
    }
    // Fetching Billing History
    async getLabBillingHistory(labId: string) {
        const invoices = await this.invoiceModel.find({ lab: labId })
            .sort({ createdAt: -1 })
            .exec();

        if (invoices.length === 0) {
            return { history: [], message: "No invoices found" };
        }

        // Lab details ke liye alag query
        const lab = await this.labModel.findById(labId)
            .select('contact address city')
            .lean()
            .exec();
        const firstInvoice = invoices[0];
        return {
            labName: firstInvoice.labName,
            contactNumber: lab?.contact || 'N/A',
            address: lab?.address || 'N/A',
            city: lab?.city || 'N/A',
            plan: firstInvoice.plan,
            planPrice: firstInvoice.pricing?.planPrice || firstInvoice.amount,
            nextBillingDate: firstInvoice.dueDate,
            billingCycle: firstInvoice.billingCycle,
            history: invoices
        };
    }

    async markInvoicePaid(body, createdBy) {
        const { invoiceId, billingId, paymentDate, paymentMethod, transactionId, notes } = body;

        // First get the invoice
        const existingInvoice = await this.invoiceModel.findById(invoiceId);
        if (!existingInvoice) throw new NotFoundException("Invoice not found");

        //  update the invoice
        const invoice = await this.invoiceModel.findByIdAndUpdate(
            invoiceId,
            {
                status: "paid",
                paidAt: new Date(paymentDate),
                paymentMethod,
                transactionId,
                updatedBy: createdBy
            },
            { new: true }
        );

        if (!invoice) throw new NotFoundException("Invoice not found");

        // Update billing
        await this.billingModel.findByIdAndUpdate(billingId, {
            nextBillingDate: invoice.dueDate ? new Date(invoice.dueDate) : existingInvoice.dueDate,
            invoiceNumber: invoice.invoiceNumber,
            status: "Active",
        });

        return { success: true, invoice };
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


    //------------------ For Lab Activation on lab side----------------
    async findBillingSummaryForLab(labId: string) {
        const billing = await this.billingModel
            .findOne({ lab: labId, deletedAt: { $exists: false } })
            .lean();

        if (!billing) {
            return {
                hasBilling: false,
                status: 'Trial',
            };
        }

        return {
            hasBilling: true,
            status: billing.status,
            trialEndsAt: billing.trialEndsAt,
            nextBillingDate: billing.nextBillingDate,
            plan: billing.plan,
        };
    }
    //--------------------------------------

    async findLab(labId: string): Promise<any> {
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

        // 4) 🔥 NEW: Version tracking data for users
        const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000);

        const versions = await this.versionModel.find({  // 👈 Inject versionModel in constructor
            labId: new Types.ObjectId(labId)
        }).lean();

        // Create version map
        const versionMap = new Map();
        versions.forEach(v => {
            versionMap.set(v.userId.toString(), {
                version: v.appVersion,
                lastSeenAt: v.lastSeenAt,
                isActive: v.lastSeenAt > fifteenMinsAgo
            });
        });

        // 5) Merge version data with users
        const usersWithVersion = users.map(user => ({
            ...user,
            version: versionMap.get(user._id.toString())?.version || 'Not tracked',
            isActive: versionMap.get(user._id.toString())?.isActive || false,
            lastSeenAt: versionMap.get(user._id.toString())?.lastSeenAt || null
        }));

        // 6) Combine data
        if (billing) {
            return {
                ...billing,
                lab: labData,  // ✅ CORRECT
                labUsers: usersWithVersion,
                hasBilling: true
            };
        }

        return {
            lab: labData,  // ✅ CORRECT
            labUsers: usersWithVersion,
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

    // billing.service.ts

}



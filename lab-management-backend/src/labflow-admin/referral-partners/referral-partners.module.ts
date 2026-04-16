import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ReferralPartner, ReferralPartnerSchema } from './schemas/referral-partner.schema';
import { PartnerLabAssignment, PartnerLabAssignmentSchema } from './schemas/partner-lab-assignment.schema';
import { CommissionRecord, CommissionRecordSchema } from './schemas/commission-record.schema';
import { Billing, BillingSchema } from '../labflow-billing/schema/billing.schema';
import { AdminUser, AdminUserSchema } from '../admin_auth/schemas/admin-user.schema';
import { AdminRole, AdminRoleSchema } from '../admin_auth/schemas/admin-role.schema';
import { ReferralPartnersService } from './referral-partners.service';
import { ReferralPartnersController } from './referral-partners.controller';
import { CommissionCalculationCron } from './cron/commission-calculation.cron';
import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';
import { AdminJwtStrategy } from '../admin_auth/strategies/admin-jwt.strategy';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: ReferralPartner.name, schema: ReferralPartnerSchema },
        { name: PartnerLabAssignment.name, schema: PartnerLabAssignmentSchema },
        { name: CommissionRecord.name, schema: CommissionRecordSchema },
        { name: Billing.name, schema: BillingSchema, collection: 'billings' },
        { name: AdminUser.name, schema: AdminUserSchema, collection: 'adminusers' },
        { name: AdminRole.name, schema: AdminRoleSchema, collection: 'adminroles' },
      ],
      'labflow_admin',
    ),
  ],
  controllers: [ReferralPartnersController],
  providers: [
    ReferralPartnersService,
    CommissionCalculationCron,
    AdminAuthGuard,
    AdminJwtStrategy,
  ],
  exports: [ReferralPartnersService],
})
export class ReferralPartnersModule {}

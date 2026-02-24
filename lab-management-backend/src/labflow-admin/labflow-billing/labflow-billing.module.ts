import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LabflowBillingController } from './labflow-billing.controller';
import { LabflowBillingService } from './labflow-billing.service';
import { Billing, BillingSchema } from './schema/billing.schema';
import { Invoice, InvoiceSchema } from './schema/invoice.schema';
import { User, UserSchema } from '@/modules/user-management/users/schemas/user.schema';
import { Lab, LabSchema } from '@/modules/laboratories/labs/schemas/labs.schema';
import { LabFlowInvoiceCounter, LabFlowInvoiceCounterSchema } from './schema/laflow-invoice-counter.schema';
import { VersionTracking, VersionTrackingSchema } from '../version-tracking/schema/version-tracking.schema';
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [
    TenantModule,
    MongooseModule.forFeature([
      { name: Billing.name, schema: BillingSchema },
      { name: Invoice.name, schema: InvoiceSchema },
      { name: LabFlowInvoiceCounter.name, schema: LabFlowInvoiceCounterSchema },
      { name: VersionTracking.name, schema: VersionTrackingSchema },
    ], 'labflow_admin'
    ),
    MongooseModule.forFeature([

      { name: User.name, schema: UserSchema },
      { name: Lab.name, schema: LabSchema },
    ]),
  ],
  controllers: [LabflowBillingController],
  providers: [LabflowBillingService],
  exports: [LabflowBillingService],
})
export class LabflowBillingModule { }

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LabflowBillingController } from './labflow-billing.controller';
import { LabflowBillingService } from './labflow-billing.service';
import { Billing, BillingSchema } from './schema/billing.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Billing.name, schema: BillingSchema }]),
  ],
  controllers: [LabflowBillingController],
  providers: [LabflowBillingService],
  exports: [LabflowBillingService],
})
export class LabflowBillingModule {}

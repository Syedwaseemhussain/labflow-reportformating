import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LabflowBillingController } from './labflow-billing.controller';
import { LabflowBillingService } from './labflow-billing.service';
import { Billing, BillingSchema } from './schema/billing.schema';
import { User, UserSchema } from '@/modules/user-management/users/schemas/user.schema';
import { Lab, LabSchema } from '@/modules/laboratories/labs/schemas/labs.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Billing.name, schema: BillingSchema },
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

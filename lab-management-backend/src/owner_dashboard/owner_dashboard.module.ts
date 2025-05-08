import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { OwnerDashboardController } from './owner_dashboard.controller';
import { OwnerDashboardService } from './owner_dashboard.service';

import { PatientTest, PatientTestSchema } from '@/patient-test/schemas/patient-test.schema';
import { InvoiceModule } from '@/invoice/invoice.module';
import { ExpenseModule } from '@/expense/expense.module';
import { LabSettingsModule } from '@/lab-settings/lab-settings.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PatientTest.name, schema: PatientTestSchema },
    ]),
    InvoiceModule,  // ✅ For InvoiceModel injection
    ExpenseModule,  // ✅ For ExpenseModel injection
    LabSettingsModule,
  ],
  controllers: [OwnerDashboardController],
  providers: [OwnerDashboardService],
})
export class OwnerDashboardModule {}

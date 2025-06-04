import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { OwnerDashboardController } from './owner_dashboard.controller';
import { OwnerDashboardService } from './owner_dashboard.service';

import { PatientTest, PatientTestSchema } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { InvoiceModule } from '@modules/finances/invoices/invoice.module';
import { ExpenseModule } from '@modules/finances/expense/expense.module';
import { LabSettingsModule } from '@modules/laboratories/lab-settings/lab-settings.module';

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

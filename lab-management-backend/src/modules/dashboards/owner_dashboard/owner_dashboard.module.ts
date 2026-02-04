import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';
import { PDFService } from './pdf.service';
import { MailerService } from '@modules/notifications/mailer/mailer.service';

import { OwnerDashboardController } from './owner_dashboard.controller';
import { OwnerDashboardService } from './owner_dashboard.service';
import { OwnerDashboardScheduler } from './owner_dashboard.scheduler';


import { PatientTest, PatientTestSchema } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { Lab, LabSchema } from '@modules/laboratories/labs/schemas/labs.schema';
import { InvoiceModule } from '@modules/finances/invoices/invoice.module';
import { ExpenseModule } from '@modules/finances/expense/expense.module';
import { LabSettingsModule } from '@modules/laboratories/lab-settings/lab-settings.module';
import { LabSettings, LabSettingsSchema } from '@modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { User, UserSchema } from '@/modules/user-management/users/schemas/user.schema';
import { MailerModule } from '@modules/notifications/mailer/mailer.module'; 
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [
     //ScheduleModule.forRoot(),
    MongooseModule.forFeature([
      { name: PatientTest.name, schema: PatientTestSchema, },
      { name: Lab.name, schema: LabSchema },
      { name: LabSettings.name, schema: LabSettingsSchema },
      {name: User.name, schema: UserSchema},
    ]),
    InvoiceModule,  // ✅ For InvoiceModel injection
    ExpenseModule,  // ✅ For ExpenseModel injection
    LabSettingsModule,
    MailerModule,
    TenantModule,
  ],
  controllers: [OwnerDashboardController],
  providers: [
    OwnerDashboardService,
    OwnerDashboardScheduler,
    PDFService,
    MailerService,
  ],
})
export class OwnerDashboardModule { }

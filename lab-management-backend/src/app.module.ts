import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module'; // ✅ Import this
import { TestsModule } from './tests/tests.module';
import { PatientsModule } from './patients/patients.module';
import { PatientTestModule } from './patient-test/patient-test.module';
import { InvoiceModule } from './invoice/invoice.module';
import { ExpenseModule } from './expense/expense.module';
import { DoctorsModule } from './doctors/doctors.module';
import { GlobalTestsModule } from './global-tests/global-tests.module';
import { LabTestsModule } from './lab-tests/lab-tests.module';
import { TestResultsModule } from './test-results/test-results.module';
import { UploadController } from './upload/upload.controller';
import { UploadModule } from './upload/upload.module';
import { LabSettingsModule } from './lab-settings/lab-settings.module';
import { OwnerDashboardController } from './owner_dashboard/owner_dashboard.controller';
import { OwnerDashboardService } from './owner_dashboard/owner_dashboard.service';
import { OwnerDashboardModule } from './owner_dashboard/owner_dashboard.module';
import { FinancialOverviewModule } from './financial-overview/financial-overview.module';
import { RolesController } from './roles/roles.controller';
import { RolesService } from './roles/roles.service';
import { RolesModule } from './roles/roles.module';
import { MailerService } from './mailer/mailer.service';
import { MailerModule } from './mailer/mailer.module';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';



@Module({
  imports: [

    ThrottlerModule.forRoot(),

    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env.production', // or just `.env` if you're running locally
    }),
    MongooseModule.forRoot(process.env.MONGODB_URI || "mongodb://localhost:27017/labflow"),


    UsersModule,
    AuthModule,
    TestsModule,
    PatientsModule,
    PatientTestModule,
    InvoiceModule,
    ExpenseModule,
    DoctorsModule,
    GlobalTestsModule,
    LabTestsModule,
    TestResultsModule,
    UploadModule,
    LabSettingsModule,
    OwnerDashboardModule,
    FinancialOverviewModule,
    RolesModule,
    MailerModule,
  ],
  controllers: [UploadController, OwnerDashboardController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    OwnerDashboardService,
  ],

})
export class AppModule {}

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

// 🌐 Global Modules
import { UsersModule } from '@modules/user-management/users/users.module';
import { RolesModule } from '@modules/user-management/roles/roles.module';
import { AuthModule } from '@modules/authentication/auth/auth.module';
import { MailerModule } from '@modules/notifications/mailer/mailer.module'; // ✅ Rename folder for clarity

// 🧪 Laboratory Modules
import { PatientsModule } from '@modules/patients/patients.module'; // ✅ Suggested move to /clinic
import { DoctorsModule } from '@/modules/panel_doctors/doctors.module';
import { PatientTestModule } from '@modules/laboratories/patient-tests/patient-test.module';
import { GlobalTestsModule } from '@modules/laboratories/global-tests/global-tests.module';
import { LabTestsModule } from '@modules/laboratories/lab-tests/lab-tests.module';
import { SampleCollectionModule } from '@modules/laboratories/sample-collection/sample-collection.module';
import { TestResultsModule } from '@modules/laboratories/test-results/test-results.module';
import { LabSettingsModule } from '@modules/laboratories/lab-settings/lab-settings.module';
import { LabStaffDoctorModule } from '@modules/labstaff_doctor/labstaff_doctor.module';
import { LabTemplatesModule } from './modules/laboratories/lab-templates/lab-templates.module';

// 💳 Finance Modules
import { InvoiceModule } from '@modules/finances/invoices/invoice.module';
import { ExpenseModule } from '@modules/finances/expense/expense.module';
import { FinancialOverviewModule } from '@modules/finances/financial-overview/financial-overview.module';

// 📂 Uploads / Files
import { UploadModule } from '@modules/file-management/upload/upload.module';
import { UploadController } from '@modules/file-management/upload/upload.controller';
import { ScheduleModule } from '@nestjs/schedule';


// 📊 Dashboard
import { OwnerDashboardModule } from '@modules/dashboards/owner_dashboard/owner_dashboard.module';
import { OwnerDashboardController } from '@modules/dashboards/owner_dashboard/owner_dashboard.controller';
import { OwnerDashboardService } from '@modules/dashboards/owner_dashboard/owner_dashboard.service';

import { AccessController } from '@modules/access/access.controller';
import { AccessModule } from '@modules/access/access.module';
import { PatientAccessModule } from '@/modules/patient-access/patient-access.module';

//  InventoryModule
import { InventoryModule } from '@modules/inventory/inventory.module';
import { StockModule } from '@modules/inventory/stock/stock.module';
import { StockIssueModule } from '@modules/inventory/stock-issue/stock-issue.module';
import { LabActiveStockModule } from '@modules/inventory/lab-active-stock/lab-active-stock.module';

//LabflowInventoryModule
import { LabflowInventoryItemsModule } from '@labflow-admin/labflow-inventoryitems/labflow-inventoryitems.module';
import { LabPerformanceStatsModule } from "@/modules/lab-performance-stats/lab-performance-stats.module";
import { LabflowBillingModule } from './labflow-admin/labflow-billing/labflow-billing.module';
import { LabsDataModule } from './labflow-admin/labs_data/labs_data.module';
import { CompanySettingsModule } from './labflow-admin/company-settings/company-settings.module';
import { RadiologyTemplatesModule } from './labflow-admin/radiology-templates/radiology-templates.module';
import { TenantModule } from './shared/common/tenant/tenant.module';
import { PermissionMode } from './shared/common/decorators/require-permission.decorator';
import { PermissionsModule } from './modules/user-management/permissions/permissions.module';
import { PatientReportsModule } from './modules/patient-portal/patient-reports/patient-reports.module';

// Version Module
import { VersionTrackingModule } from './labflow-admin/version-tracking/version-tracking.module';

// Audit Module
import { AdminAuditModule } from './labflow-admin/admin-audit/admin-audit.module';

// Lab Usage Module
import { LabUsageModule } from './labflow-admin/lab-usage/lab-usage.module';

// Referral Partners Module
import { ReferralPartnersModule } from './labflow-admin/referral-partners/referral-partners.module';

@Module({
  imports: [
    // Global config
    ThrottlerModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env.production', // ✅ Change to .env.dev for local
    }),

    // LABFLOW LABS DATABASE (default connection)
    MongooseModule.forRootAsync({
      useFactory: async () => ({
        // const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/labflow'
        uri: process.env.MONGODB_URI || process.env.Test_MONGODB_URI || 'mongodb://localhost:27017/labflow',
        dbName: process.env.LAB_DB_NAME || 'Testing_LabFlow',

      }),
    }),

    // LABFLOW ADMIN DATABASE
    MongooseModule.forRootAsync({
      connectionName: 'labflow_admin',
      useFactory: async () => ({
        uri: process.env.Super_ADMIN_URI,
        dbName: process.env.SUPERADMIN_DB_NAME || 'labflow_admin', // ✅ Environment variable
      }),
    }),


    // Feature Modules
    UsersModule,
    RolesModule,
    AuthModule,
    MailerModule,
    TenantModule,
    PermissionsModule,

    PatientsModule,
    DoctorsModule,
    PatientTestModule,
    GlobalTestsModule,
    LabTestsModule,
    SampleCollectionModule,
    TestResultsModule,
    LabSettingsModule,
    LabStaffDoctorModule,
    LabTemplatesModule,

    InvoiceModule,
    ExpenseModule,
    FinancialOverviewModule,
    InventoryModule,
    StockModule,
    StockIssueModule,
    LabActiveStockModule,

    UploadModule,
    ScheduleModule.forRoot(),
    OwnerDashboardModule,
    AccessModule,
    PatientAccessModule,
    PatientReportsModule,

    //LabflowInventoryModule
    LabflowInventoryItemsModule,
    LabPerformanceStatsModule,
    LabflowBillingModule,
    LabsDataModule,
    CompanySettingsModule,
    RadiologyTemplatesModule,

    //Version Tracking
    VersionTrackingModule,

    // Audit
    AdminAuditModule,

    // Lab Usage
    LabUsageModule,

    // Referral Partners
    ReferralPartnersModule,


  ],
  controllers: [UploadController, OwnerDashboardController, AccessController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    OwnerDashboardService,
  ],
})
export class AppModule { }

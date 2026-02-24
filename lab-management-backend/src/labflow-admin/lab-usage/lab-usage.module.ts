// import { Module } from '@nestjs/common';
// import { MongooseModule } from '@nestjs/mongoose';
// import { ScheduleModule } from '@nestjs/schedule';

// import { LabUsage, LabUsageSchema } from './schemas/lab-usage.schema';
// import { LabUsageService } from './lab-usage.service';
// import { LabUsageController } from './lab-usage.controller';
// import { LabUsageCron } from './cron/lab-usage.cron';

// // Import feature modules instead of raw schemas
// import { PatientsModule } from '@/modules/patients/patients.module';
// import { PatientTestModule } from '@/modules/laboratories/patient-tests/patient-test.module';
// import { InvoiceModule } from '@/modules/finances/invoices/invoice.module';
// import { TestResultsModule } from '@/modules/laboratories/test-results/test-results.module';
// import { LabsModule } from '@/modules/laboratories/labs/labs.module';
// import { LabTestsModule } from '@/modules/laboratories/lab-tests/lab-tests.module';
// import { DoctorsModule } from '@/modules/panel_doctors/doctors.module';
// import { InventoryModule } from '@/modules/inventory/inventory.module';
// import { StockIssueModule } from '@/modules/inventory/stock-issue/stock-issue.module';
// import { StockModule } from '@/modules/inventory/stock/stock.module';
// import { SampleCollectionModule } from '@/modules/laboratories/sample-collection/sample-collection.module';

// @Module({
//   imports: [
//         // SuperAdmin DB connection
//     MongooseModule.forFeature(
//       [{ name: LabUsage.name, schema: LabUsageSchema }],
//       'labflow_admin'
//     ),

//     // Import modules instead of directly registering schemas
//     PatientsModule,
//     PatientTestModule,
//     InvoiceModule,
//     TestResultsModule,
//     LabsModule,
//     LabTestsModule,
//     SampleCollectionModule,
//     DoctorsModule,
//     InventoryModule,
//     StockIssueModule,
//     StockModule,
//   ],
//   controllers: [LabUsageController],
//   providers: [LabUsageService, LabUsageCron],
//   exports: [LabUsageService],
// })
// export class LabUsageModule { }
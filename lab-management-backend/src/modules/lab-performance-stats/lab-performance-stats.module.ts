import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { LabPerformanceStatsService } from "./lab-performance-stats.service";
import { LabPerformanceStatsController } from "./lab-performance-stats.controller";
import { PatientTest, PatientTestSchema } from "@/modules/laboratories/patient-tests/schemas/patient-test.schema";
import { Invoice, InvoiceSchema } from '@/modules/finances/invoices/schemas/invoice.schema';
import { LabSettings, LabSettingsSchema } from "../laboratories/lab-settings/schemas/lab-settings.schema";

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PatientTest.name, schema: PatientTestSchema },
      { name: Invoice.name, schema: InvoiceSchema },
      {name : LabSettings.name, schema: LabSettingsSchema}
    ])
  ],
  controllers: [LabPerformanceStatsController],
  providers: [LabPerformanceStatsService],
})
export class LabPerformanceStatsModule {}

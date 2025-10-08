import { Module } from "@nestjs/common";
import { MongooseModule } from "@nestjs/mongoose";
import { LabPerformanceStatsService } from "./lab-performance-stats.service";
import { LabPerformanceStatsController } from "./lab-performance-stats.controller";
import { PatientTest, PatientTestSchema } from "@/modules/laboratories/patient-tests/schemas/patient-test.schema";

@Module({
  imports: [
    MongooseModule.forFeature([{ name: PatientTest.name, schema: PatientTestSchema }])
  ],
  controllers: [LabPerformanceStatsController],
  providers: [LabPerformanceStatsService],
})
export class LabPerformanceStatsModule {}

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PatientReportsController } from './patient-reports.controller';
import { TestResultsModule } from '@/modules/laboratories/test-results/test-results.module';
import { PatientJwtAuthGuard } from '@/shared/common/guards/patient-jwt-auth.guard';

@Module({
  imports: [
    TestResultsModule, // 🔑 REQUIRED
    JwtModule.register({
      secret: process.env.PATIENT_JWT_SECRET,
    }),
  ],
  controllers: [PatientReportsController],
  providers: [PatientJwtAuthGuard],
})
export class PatientReportsModule { }

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { PatientAccessController } from './patient-access.controller';
import { PatientAccessService } from './patient-access.service';
import { Patient, PatientSchema } from '@/modules/patients/schemas/patient.schema';
import { PatientAccess, PatientAccessSchema } from './schemas/patient-access.schema'; // ✅ ADD THIS
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Patient.name, schema: PatientSchema },
      { name: PatientAccess.name, schema: PatientAccessSchema }, // ✅ ADD THIS
    ]),
    JwtModule.register({
      secret: process.env.PATIENT_JWT_SECRET,
      signOptions: { expiresIn: '7d' },
    }), TenantModule,
  ],
  controllers: [PatientAccessController],
  providers: [PatientAccessService],
  exports: [PatientAccessService],
})
export class PatientAccessModule {}

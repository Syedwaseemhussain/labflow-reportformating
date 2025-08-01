import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PatientController } from './patients.controller';
import { PatientService } from './patients.service';
import { Patient, PatientSchema } from './schemas/patient.schema';
import { UsersModule } from '@/modules/user-management/users/users.module';
import { SharedAuthModule } from '@shared/common/shared-auth.module';
import { PatientJwtAuthGuard } from '@shared/common/guards/patient-jwt-auth.guard';

@Module({
  imports: [
      MongooseModule.forFeature([{ name: Patient.name, schema: PatientSchema }]),
      UsersModule,SharedAuthModule,
  ],
  controllers: [PatientController],
   providers: [PatientService],

})
export class PatientsModule {}

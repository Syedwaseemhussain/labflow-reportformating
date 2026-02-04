import { Module, forwardRef } from '@nestjs/common'; // ✅ Import forwardRef
import { MongooseModule } from '@nestjs/mongoose';
import { DoctorsService } from './doctors.service';
import { DoctorsController } from './doctors.controller';
import { Doctor, DoctorSchema } from './schemas/doctor.schema';
import { PatientTest, PatientTestSchema } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { PatientTestModule } from '@modules/laboratories/patient-tests/patient-test.module';
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Doctor.name, schema: DoctorSchema },
      { name: PatientTest.name, schema: PatientTestSchema },
    ]), TenantModule,
    forwardRef(() => PatientTestModule), // ✅ Important change here
  ],
  controllers: [DoctorsController],
  providers: [DoctorsService],
})
export class DoctorsModule {}

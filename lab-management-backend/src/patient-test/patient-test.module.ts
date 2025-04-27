import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PatientTest, PatientTestSchema } from './schemas/patient-test.schema';
import { Doctor, DoctorSchema } from '@/doctors/schemas/doctor.schema'; // ✅ Import DoctorSchema
import { PatientTestService } from './patient-test.service';
import { PatientTestController } from './patient-test.controller';
import { DoctorsModule } from '@/doctors/doctors.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PatientTest.name, schema: PatientTestSchema },
      //{ name: test.name, schema: PatientTestSchema },
      { name: Doctor.name, schema: DoctorSchema }, // ✅ ADD THIS LINE
    ]),
    forwardRef(() => DoctorsModule),
  ],
  controllers: [PatientTestController],
  providers: [PatientTestService],
  exports: [PatientTestService, MongooseModule],
})
export class PatientTestModule {}

import { Module, forwardRef } from '@nestjs/common'; // ✅ Import forwardRef
import { MongooseModule } from '@nestjs/mongoose';
import { DoctorsService } from './doctors.service';
import { DoctorsController } from './doctors.controller';
import { Doctor, DoctorSchema } from './schemas/doctor.schema';
import { PatientTest, PatientTestSchema } from '@/patient-test/schemas/patient-test.schema';
import { PatientTestModule } from '@/patient-test/patient-test.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Doctor.name, schema: DoctorSchema },
      { name: PatientTest.name, schema: PatientTestSchema },
    ]),
    forwardRef(() => PatientTestModule), // ✅ Important change here
  ],
  controllers: [DoctorsController],
  providers: [DoctorsService],
})
export class DoctorsModule {}

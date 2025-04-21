import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PatientTest, PatientTestSchema } from './schemas/patient-test.schema';
import { PatientTestService } from './patient-test.service';
import { PatientTestController } from './patient-test.controller';


@Module({
  imports: [
    MongooseModule.forFeature([{ name: PatientTest.name, schema: PatientTestSchema }])
  ],
  controllers: [PatientTestController],
  providers: [PatientTestService],
  exports: [PatientTestService]
})
export class PatientTestModule {}

import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PatientTest, PatientTestSchema } from './schemas/patient-test.schema';
import { Doctor, DoctorSchema } from '@/modules/panel_doctors/schemas/doctor.schema';
import { PatientTestService } from './patient-test.service';
import { PatientTestController } from './patient-test.controller';
import { DoctorsModule } from '@/modules/panel_doctors/doctors.module';
import { TestResult, TestResultSchema } from '@modules/laboratories/test-results/schemas/test-result.schema';
import { SampleCollection, SampleCollectionSchema } from '@modules/laboratories/sample-collection/schemas/sample-collection.schema';
import { Invoice, InvoiceSchema } from '@/modules/finances/invoices/schemas/invoice.schema';
import { LabSettings, LabSettingsSchema } from '../lab-settings/schemas/lab-settings.schema';
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PatientTest.name, schema: PatientTestSchema },
      { name: TestResult.name, schema: TestResultSchema },
      { name: Doctor.name, schema: DoctorSchema },
      { name: SampleCollection.name, schema: SampleCollectionSchema },
      { name: Invoice.name, schema: InvoiceSchema },
      {name: LabSettings.name, schema: LabSettingsSchema},
    ]), TenantModule,
    forwardRef(() => DoctorsModule),
  ],
  controllers: [PatientTestController],
  providers: [PatientTestService],
  exports: [PatientTestService, MongooseModule],
})
export class PatientTestModule { }

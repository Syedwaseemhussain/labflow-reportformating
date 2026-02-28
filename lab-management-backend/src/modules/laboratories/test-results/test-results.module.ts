import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TestResultsController } from './test-results.controller';
import { TestResultsService } from './test-results.service';
import { LabTest, LabTestSchema } from '../lab-tests/schemas/lab-test.schema';
import { TestResult, TestResultSchema } from './schemas/test-result.schema';
import { PatientTest } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';
import { PatientJwtAuthGuard } from '@/shared/common/guards/patient-jwt-auth.guard';
import { SharedAuthModule } from '@/shared/common/shared-auth.module';
import { Patient, PatientSchema } from '@modules/patients/schemas/patient.schema';
import { SampleCollection, SampleCollectionSchema } from '@modules/laboratories/sample-collection/schemas/sample-collection.schema';
import { Invoice, InvoiceSchema } from '@/modules/finances/invoices/schemas/invoice.schema';
import { TenantModule } from '@/shared/common/tenant/tenant.module';



@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LabTest.name, schema: LabTestSchema },
      { name: TestResult.name, schema: TestResultSchema },
      { name: PatientTest.name, schema: PatientTest },
      { name: Patient.name, schema: PatientSchema },
      { name: 'SampleCollection', schema: SampleCollectionSchema },
      { name: Invoice.name, schema: InvoiceSchema },

    ]),
    SharedAuthModule, TenantModule
  ],
  controllers: [TestResultsController],
  providers: [TestResultsService], // ✅ Add guard if used as provider
  exports: [TestResultsService],
})
export class TestResultsModule { }

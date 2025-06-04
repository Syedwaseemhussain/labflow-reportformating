import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TestResultsController } from './test-results.controller';
import { TestResultsService } from './test-results.service';
import { TestResult, TestResultSchema } from './schemas/test-result.schema';
import { PatientTest, PatientTestDocument } from '@modules/laboratories/patient-tests/schemas/patient-test.schema';


@Module({
  imports: [
    MongooseModule.forFeature([
        { name: TestResult.name, schema: TestResultSchema },
        { name: PatientTest.name, schema: PatientTest },

        ])
  ],
  controllers: [TestResultsController],
  providers: [TestResultsService],
})
export class TestResultsModule {}

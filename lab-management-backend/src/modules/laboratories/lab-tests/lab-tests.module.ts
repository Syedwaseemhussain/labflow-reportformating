// src/lab-tests/lab-test.module.ts

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LabTest, LabTestSchema } from './schemas/lab-test.schema';
import { GlobalTest, GlobalTestSchema } from '@modules/laboratories/global-tests/schemas/global-test.schema'; // ✅ import Global Test schema
import { LabTestService } from './lab-tests.service';
import { LabTestController } from './lab-tests.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LabTest.name, schema: LabTestSchema },
      { name: GlobalTest.name, schema: GlobalTestSchema },
    ]),
  ],
  controllers: [LabTestController],
  providers: [LabTestService],
   exports: [MongooseModule],
})
export class LabTestsModule {}

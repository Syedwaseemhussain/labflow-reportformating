// src/lab-tests/lab-test.module.ts

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LabTest, LabTestSchema } from './schemas/lab-test.schema';
import { GlobalTest, GlobalTestSchema } from '@modules/laboratories/global-tests/schemas/global-test.schema'; // ✅ import Global Test schema
import { HealthPackage, HealthPackageSchema } from './schemas/health-package.schema';
import { LabTestService } from './lab-tests.service';
import { LabTestController } from './lab-tests.controller';
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LabTest.name, schema: LabTestSchema },
      { name: GlobalTest.name, schema: GlobalTestSchema },
      {name: HealthPackage.name, schema: HealthPackageSchema}
    ]),
    TenantModule,
  ],
  controllers: [LabTestController],
  providers: [LabTestService],
   exports: [MongooseModule],
})
export class LabTestsModule {}

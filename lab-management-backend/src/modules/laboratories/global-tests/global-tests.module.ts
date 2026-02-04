// src/modules/global-tests/global-tests.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GlobalTest, GlobalTestSchema } from './schemas/global-test.schema';
import { GlobalTestsController } from './global-tests.controller';
import { GlobalTestsService } from './global-tests.service';
import { TenantModule } from '@/shared/common/tenant/tenant.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: GlobalTest.name, schema: GlobalTestSchema }]),
    TenantModule,
  ],
  controllers: [GlobalTestsController],
  providers: [GlobalTestsService],
  exports: [GlobalTestsService], // taake Lab Tests me bhi Global fetch kar sakein
})
export class GlobalTestsModule {}

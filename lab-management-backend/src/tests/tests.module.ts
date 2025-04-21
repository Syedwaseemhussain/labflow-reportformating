import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { TestsService } from './tests.service';
import { TestsController } from './tests.controller';
import { Test, TestSchema } from './schemas/test.schema'; // adjust path if needed

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Test.name, schema: TestSchema }])
  ],
  providers: [TestsService],
  controllers: [TestsController],
  exports: [TestsService],
})
export class TestsModule {}

// labs.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Lab, LabSchema } from './schemas/labs.schema';
import { LabService } from './lab.service';       // ✅ add service
import { LabController } from './lab.controller'; // ✅ add controller

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Lab.name, schema: LabSchema }]),
  ],
  providers: [LabService],
  controllers: [LabController],
  exports: [MongooseModule, LabService], // ✅ export service if used in other modules
})
export class LabsModule {}


// labs.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Lab, LabSchema } from './schemas/labs.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Lab.name, schema: LabSchema }]),
  ],
  exports: [MongooseModule], // ✅ make sure to export it!
})
export class LabsModule {}

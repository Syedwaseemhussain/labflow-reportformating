// src/settings/lab-settings.module.ts

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LabSettings, LabSettingsSchema } from './schemas/lab-settings.schema';
import { LabSettingsService } from './lab-settings.service';
import { LabSettingsController } from './lab-settings.controller';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: LabSettings.name, schema: LabSettingsSchema }]),
  ],
  exports: [MongooseModule],
  providers: [LabSettingsService],
  controllers: [LabSettingsController],
})
export class LabSettingsModule {}

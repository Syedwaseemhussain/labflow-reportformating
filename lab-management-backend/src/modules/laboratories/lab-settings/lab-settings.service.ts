// src/settings/lab-settings.service.ts

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { LabSettings, LabSettingsDocument } from './schemas/lab-settings.schema';
import { Model, Types } from 'mongoose';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@Injectable()
export class LabSettingsService {
  constructor(
    @InjectModel(LabSettings.name)
    private settingsModel: Model<LabSettingsDocument>,
  ) {}

  async getSettings(labId: string) {
    return this.settingsModel.findOne({ labId: new Types.ObjectId(labId)  }).lean() || null;
  }

  async updateSettings(labId: string, dto: UpdateSettingsDto) {
    return this.settingsModel.findOneAndUpdate(
      { labId: new Types.ObjectId(labId) },
      { $set: dto },
      { upsert: true, new: true },
    );
  }

  async updateOperationalCategories(labId: string, operationalCategories: string[]) {
    return this.settingsModel.findOneAndUpdate(
      { labId: new Types.ObjectId(labId) },
      { $set: { operationalCategories } },
      { upsert: true, new: true },
    );
  }


}

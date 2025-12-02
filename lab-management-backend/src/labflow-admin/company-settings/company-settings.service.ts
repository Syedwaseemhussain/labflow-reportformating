import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CompanySettings } from './schema/company-settings.schema';
import { UpdateCompanySettingsDto } from './dto/company-settings.dto';

@Injectable()
export class CompanySettingsService {
    constructor(
        @InjectModel(CompanySettings.name, 'labflow_admin')
        private companyModel: Model<CompanySettings>,
    ) { }

    async getSettings() {
        const doc = await this.companyModel.findOne();
        return doc || {};
    }

    async upsertSettings(dto: UpdateCompanySettingsDto) {
        const doc = await this.companyModel.findOneAndUpdate(
            {},
            dto,
            { new: true, upsert: true }
        );
        return doc;
    }
}

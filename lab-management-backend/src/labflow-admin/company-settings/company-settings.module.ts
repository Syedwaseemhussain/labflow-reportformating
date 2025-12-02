import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CompanySettings, CompanySettingsSchema } from './schema/company-settings.schema';
import { CompanySettingsService } from './company-settings.service';
import { CompanySettingsController } from './company-settings.controller';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: CompanySettings.name, schema: CompanySettingsSchema }
        ], 'labflow_admin'
        ),
    ],
    controllers: [CompanySettingsController],
    providers: [CompanySettingsService],
})
export class CompanySettingsModule { }

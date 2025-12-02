import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CompanySettingsService } from './company-settings.service';
import { UpdateCompanySettingsDto } from './dto/company-settings.dto';
import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';


@Controller('company-settings')
export class CompanySettingsController {
    constructor(private readonly service: CompanySettingsService) { }

    @UseGuards(AdminAuthGuard)
    @Get()
    async getCompanyInfo() {
        return this.service.getSettings();
    }

    @UseGuards(AdminAuthGuard)
    @Post()
    async updateCompanyInfo(@Body() dto: UpdateCompanySettingsDto) {
        return this.service.upsertSettings(dto);
    }
}

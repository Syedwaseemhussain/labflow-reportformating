// src/settings/lab-settings.controller.ts

import { Controller, Get, Patch, Body, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { LabSettingsService } from './lab-settings.service';
import { UpdateSettingsDto } from './dto/update-settings.dto';

@UseGuards(JwtAuthGuard)
@Controller('settings')
export class LabSettingsController {
  constructor(private readonly settingsService: LabSettingsService) {}

  @Get()
  async getSettings(@Req() req) {
    const labId = req.user.labId;
    return this.settingsService.getSettings(labId);
  }

  @Patch()
  async updateSettings(@Req() req, @Body() dto: UpdateSettingsDto) {
    const labId = req.user.labId;
    return this.settingsService.updateSettings(labId, dto);
  }
  @Patch(':labId/operational-categories')
    async updateOperationalCategories(@Req() req, @Body() dto: UpdateSettingsDto)
    {
        const labId = req.user.labId;
      return this.settingsService.updateOperationalCategories(labId, dto.operationalCategories ?? []);
    }
}

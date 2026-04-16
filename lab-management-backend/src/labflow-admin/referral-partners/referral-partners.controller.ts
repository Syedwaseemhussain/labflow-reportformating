import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';
import { ReferralPartnersService } from './referral-partners.service';
import { CreatePartnerDto } from './dto/create-partner.dto';
import { UpdatePartnerDto } from './dto/update-partner.dto';
import { AssignLabDto } from './dto/assign-lab.dto';

@UseGuards(AdminAuthGuard)
@Controller('admin/referrals')
export class ReferralPartnersController {
  constructor(private readonly service: ReferralPartnersService) {}

  // ─── Partners ─────────────────────────────────────────

  @Post('partners')
  async createPartner(@Body() dto: CreatePartnerDto) {
    return this.service.createPartner(dto);
  }

  @Get('partners')
  async getAllPartners(
    @Query('search') search?: string,
    @Query('status') status?: string,
  ) {
    return this.service.getAllPartners(search, status);
  }

  @Get('stats')
  async getGlobalStats() {
    return this.service.getGlobalStats();
  }

  @Get('partners/:id')
  async getPartnerById(@Param('id') id: string) {
    return this.service.getPartnerById(id);
  }

  @Patch('partners/:id')
  async updatePartner(
    @Param('id') id: string,
    @Body() dto: UpdatePartnerDto,
  ) {
    return this.service.updatePartner(id, dto);
  }

  // ─── Lab Assignments ──────────────────────────────────

  @Post('partners/:id/assign')
  async assignLab(
    @Param('id') partnerId: string,
    @Body() dto: AssignLabDto,
  ) {
    return this.service.assignLabToPartner(partnerId, dto);
  }

  @Get('partners/:id/labs')
  async getPartnerLabs(@Param('id') partnerId: string) {
    return this.service.getPartnerLabs(partnerId);
  }

  // ─── Commissions ──────────────────────────────────────

  @Get('partners/:id/commissions')
  async getPartnerCommissions(
    @Param('id') partnerId: string,
    @Query('status') status?: string,
  ) {
    return this.service.getPartnerCommissions(partnerId, status);
  }

  @Post('commissions/calculate')
  async calculateCommissions(@Body('period') period?: string) {
    return this.service.calculateCommissions(period);
  }

  @Patch('commissions/:id/pay')
  async markCommissionPaid(@Param('id') commissionId: string) {
    return this.service.markCommissionPaid(commissionId);
  }
}

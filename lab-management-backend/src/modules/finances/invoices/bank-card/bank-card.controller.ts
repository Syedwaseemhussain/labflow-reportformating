import {
  Controller, Get, Post, Patch, Body, UseGuards, Req, Param,
} from '@nestjs/common';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { CreateBankCardDto } from './dto/create-bank-card.dto';
import { BankCardService } from './bank-card.service';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';

@Controller('invoice/bank-cards')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class BankCardController {
  constructor(private readonly service: BankCardService) { }

  @Get()
  //@RequirePermissions (['view_cards'])
  async getAll(@Req() req) {
    return this.service.findByLab(req.user.labId);
  }

  @Post()
  @RequirePermissions(['add_cards'])
  async create(@Req() req, @Body() dto: CreateBankCardDto) {
    return this.service.create(req.user.labId, dto);
  }

  @Patch(':id/toggle')
  @RequirePermissions(['toggle_cards'])
  async toggle(@Param('id') id: string, @Req() req) {
    return this.service.toggleActive(req.user.labId, id);
  }


  @Patch(':id')
  @RequirePermissions(['edit_cards'])
  async updateCard(
    @Param('id') id: string,
    @Req() req,
    @Body() dto: Partial<CreateBankCardDto>
  ) {
    return this.service.update(id, req.user.labId, dto);
  }

}

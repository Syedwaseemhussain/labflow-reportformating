import {
  Controller, Get, Post, Patch, Body, UseGuards, Req, Param,
} from '@nestjs/common';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { CreateBankCardDto } from './dto/create-bank-card.dto';
import { BankCardService } from './bank-card.service';

@Controller('invoice/bank-cards')
@UseGuards(JwtAuthGuard)
export class BankCardController {
  constructor(private readonly service: BankCardService) {}

  @Get()
  async getAll(@Req() req) {
      console.log("✅ Fetching cards for labId:", req.user.labId);
    return this.service.findByLab(req.user.labId);
  }

  @Post()
  async create(@Req() req, @Body() dto: CreateBankCardDto) {
        console.log("BankCard DTO:", dto);
    return this.service.create(req.user.labId, dto);
  }

  @Patch(':id/toggle')
  async toggle(@Param('id') id: string, @Req() req) {
    return this.service.toggleActive(req.user.labId, id);
  }


  @Patch(':id')
  async updateCard(
    @Param('id') id: string,
    @Req() req,
    @Body() dto: Partial<CreateBankCardDto>
  ) {
    return this.service.update(id, req.user.labId, dto);
  }

}

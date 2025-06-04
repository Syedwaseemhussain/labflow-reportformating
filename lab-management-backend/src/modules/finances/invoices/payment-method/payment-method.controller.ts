import {
  Controller, Get, Post, Patch, Body, UseGuards, Param,
  Req
} from '@nestjs/common';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { CreatePaymentMethodDto } from './dto/create-payment-method.dto';
import { PaymentMethodService } from './payment-method.service';

@Controller('invoice/payment-methods')
@UseGuards(JwtAuthGuard)
export class PaymentMethodController {
  constructor(private readonly service: PaymentMethodService) {}

  @Get()
  async getAll(@Req() req) {
    return this.service.findByLab(req.user.labId);
  }

  @Post()
  async create(@Req() req, @Body() dto: CreatePaymentMethodDto) {
    return this.service.create(req.user.labId, dto);
  }

  @Patch(':id/toggle')
  async toggle(@Param('id') id: string, @Req() req) {
    return this.service.toggleActive(req.user.labId, id);
  }

}

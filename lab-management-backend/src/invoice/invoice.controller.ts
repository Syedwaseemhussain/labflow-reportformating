import {
  Controller, Get, Query,
  Post,
  Body,
  Req,
  UseGuards,
  BadRequestException,
  Patch,
} from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('invoices')
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Post('create')
  @UseGuards(JwtAuthGuard)
  async createInvoice(@Body() body: any, @Req() req) {
    const { patientId, tests, visitDate } = body;
    const user = req.user;

    if (!patientId || !tests?.length) {
      throw new BadRequestException('Patient and tests are required.');
    }

    return this.invoiceService.createInvoice({
      patientId,
      tests,
      visitDate,
      paymentStatus: body.paymentStatus || 'Unpaid', // default if not provided
      paymentMethod: body.paymentMethod || null,
      bankName: body.bankName || null,
      user: {
        _id: user._id,
        labId: user.labId,
        labShortCode: user.labShortCode,

      },
    });
  }

  @Get('filter')
  @UseGuards(JwtAuthGuard)
  async getWithFilters(@Req() req, @Query() query) {
    return this.invoiceService.getInvoicesByLabWithFilters(req.user.labId, query);
  }

  @Get('total-revenue')
  @UseGuards(JwtAuthGuard)
  async getTotalRevenue(@Req() req, @Query() query) {
    return this.invoiceService.getTotalRevenue(req.user.labId, query);
  }

  @Patch('mark-paid')
  @UseGuards(JwtAuthGuard)
  async markAsPaid(@Req() req, @Body() body: { invoiceId: string; paymentMethod: string; bankName?: string }) {
    return this.invoiceService.markAsPaid(body.invoiceId, {
      paymentMethod: body.paymentMethod,
      bankName: body.bankName,
    });
  }





}

import {
  Controller, Get, Query,
  Post,
  Body,
  Req,
  UseGuards,
  BadRequestException,
  Patch,
  Param,
} from '@nestjs/common';
import { InvoiceService } from './invoice.service';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';
import { GetInvoicesDto } from './dto/get-invoices.dto';

@Controller('invoices')
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) { }

  @Post('create')
  @UseGuards(JwtAuthGuard)
  async createInvoice(@Body() body: any, @Req() req) {
    const { patientId, tests, visitDate, invoiceMode, packageId, } = body;
    const user = req.user;

    if (!patientId || !tests?.length) {
      throw new BadRequestException('Patient and tests are required.');
    }

    if (invoiceMode === 'tests' && !tests?.length) {
      throw new BadRequestException('Tests are required for tests invoice.');
    }

    if (invoiceMode === 'package' && !packageId) {
      throw new BadRequestException('Package ID is required for package invoice.');
    }

    return this.invoiceService.createInvoice({
      patientId,
      tests,
      visitDate,
      paymentStatus: body.paymentStatus || 'Unpaid', // default if not provided
      paymentMethod: body.paymentMethod || null,
      bankName: body.bankName || null,
      paidAmount: body.paidAmount || null,
      discountType: body.discountType || 'percentage',
      discount: typeof body.discount === "number" ? body.discount : 0,
      fixedDiscount: typeof body.fixedDiscount === "number" ? body.fixedDiscount : 0,
      sampleCollectionType: body.sampleCollectionType,
      user: {
        _id: user._id,
        labId: user.labId,
        labShortCode: user.labShortCode,

      },
    });
  }

  @Get('filter')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['view_finance'])
  async getWithFilters(
    @Req() req,
    @Query() query: GetInvoicesDto
  ) {

    return this.invoiceService.getInvoicesByLabWithFilters(
      req.user.labId,
      query
    );

  }

  @Get('total-revenue')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['view_finance'])
  async getTotalRevenue(@Req() req, @Query() query) {
    return this.invoiceService.getTotalRevenue(req.user.labId, query);
  }

  @Get('export')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['export_finance'])
  async exportFinanceData(
    @Req() req,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('paymentStatuses') paymentStatuses?: string,
    @Query('includeExpenses') includeExpenses?: string,
    @Query('search') search?: string,
  ) {
    if (!startDate || !endDate) {
      throw new BadRequestException('startDate and endDate are required for export.');
    }

    return this.invoiceService.getFinanceExportData(req.user.labId, {
      startDate,
      endDate,
      paymentStatuses: paymentStatuses
        ? paymentStatuses.split(',').map(s => s.trim())
        : undefined,
      includeExpenses: includeExpenses === 'true',
      search,
    });
  }

  @Patch('mark-paid')
  @UseGuards(JwtAuthGuard)
  async markAsPaid(
    @Req() req,
    @Body() body: { invoiceId: string; paidAmount: number; paymentMethod: string; bankName?: string }
  ) {
    if (!body.invoiceId || !body.paidAmount || !body.paymentMethod) {
      throw new BadRequestException("Invoice ID, paid amount, and payment method are required.");
    }

    return this.invoiceService.markAsPaid(body.invoiceId, {
      paidAmount: body.paidAmount,
      paymentMethod: body.paymentMethod,
      bankName: body.bankName,
      labId: req.user.labId,
    });
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['view_finance'])
  async getInvoiceById(
    @Param('id') id: string,
    @Req() req
  ) {
    const user = req.user; // JWT user context
    return this.invoiceService.getInvoiceById(id, user.labId);
  }

  @Get('by-lab/date-range')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(['view_finance'])
  async getInvoicesByDateRange(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Req() req
  ) {
    const user = req.user;
    return this.invoiceService.getInvoicesByDateRange(
      user.labId,
      new Date(startDate),
      new Date(endDate)
    );
  }


  @Get('dailysummary/date-range')
  @UseGuards(JwtAuthGuard)
  async getdailysummaryByDateRange(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Req() req
  ) {
    const user = req.user;
    return this.invoiceService.getInvoicesByDateRange(
      user.labId,
      new Date(startDate),
      new Date(endDate)
    );
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async updateInvoice(
    @Param('id') id: string,
    @Body() body: any,
    @Req() req
  ) {
    // Only allow user/lab to update their own invoice
    //console.log('PATCH INVOICE CONTROLLER:', { id, user: req.user });
    return this.invoiceService.updateInvoice(id, body, req.user);
  }


}







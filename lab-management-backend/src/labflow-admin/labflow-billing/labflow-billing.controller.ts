import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  HttpStatus,
  HttpCode,
  BadRequestException,
  Req,
  UseGuards,
  ForbiddenException
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { LabflowBillingService } from './labflow-billing.service';
import { GenerateInvoiceDto } from './dto/generate-invoice.dto';
import { UpdateBillingDto } from './dto/update-billing.dto';
import { BillingQueryDto } from './dto/billing-query.dto';
import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';


//****** Don't Add AdminAuthGuard on controller level, Some functions are called at Lab level */



@ApiTags('billing')
@ApiBearerAuth()
@Controller('billing')
export class LabflowBillingController {
  constructor(private readonly billingService: LabflowBillingService) { }




  //****** Used at Lab Dashboard to check the Billing Date, Don't mess with it */
  @UseGuards(JwtAuthGuard)
  @Get('lab/me')
  @ApiOperation({ summary: 'Get billing summary for logged-in lab' })
  findMyBilling(@Req() req: any) {
    return this.billingService.findBillingSummaryForLab(req.user.labId);
  }

  //***************************************************************************** */



  @UseGuards(AdminAuthGuard)
  @Post('generate-invoice')
  @ApiOperation({ summary: 'Generate invoice for billing record' })
  async generateInvoice(
    @Body() generateInvoiceDto: GenerateInvoiceDto,
    @Req() req: any
  ) {
    try {
      const result = await this.billingService.generateLabFlowInvoice(
        generateInvoiceDto,
        req.user.id
      );

      return {
        success: true,
        message: 'Invoice generated successfully',
        data: result
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @UseGuards(AdminAuthGuard)
  @Get("history/:labId")
  @ApiOperation({
    summary: 'Get lab invoice history with lab details'  // ✅ Correct summary
  })
  async getLabBillingHistory(@Param("labId") labId: string) {
    return this.billingService.getLabBillingHistory(labId);
  }


  @UseGuards(AdminAuthGuard)
  @Get('labflow/lab/:labId')
  @ApiOperation({ summary: 'Admin: get lab billing + users' })
  findLabForAdmin(@Param('labId') labId: string) {
    return this.billingService.findLab(labId);
  }


  @UseGuards(AdminAuthGuard)
  @Patch("mark-paid")
  @ApiOperation({ summary: "Mark Lab Invoice as Paid" })
  async markInvoicePaid(
    @Body() body: {
      invoiceId: string;
      billingId: string;
      paymentDate: string;
      paymentMethod: string;
      transactionId?: string;
      notes?: string;
    },
    @Req() req: any // Add this to get user info
  ) {
    const createdBy = req.user?.id; // Adjust based on your auth setup
    return this.billingService.markInvoicePaid(body, createdBy);
  }








  // @Post()
  // @ApiOperation({ summary: 'Create new billing record' })
  // @ApiResponse({ status: 201, description: 'Billing record created successfully' })
  // @ApiResponse({ status: 409, description: 'Billing record already exists for this lab' })
  // create(@Body() createBillingDto: GenerateInvoiceDto) {
  //   return this.billingService.create(GenerateInvoiceDto);
  // }

  @UseGuards(AdminAuthGuard)
  @Get()
  @ApiOperation({ summary: 'Get all billing records with pagination and filtering' })
  findAll(@Query() query: BillingQueryDto) {
    return this.billingService.findAll(query);
  }

  @UseGuards(AdminAuthGuard)
  @Get('stats')
  @ApiOperation({ summary: 'Get billing statistics and revenue data' })
  getStats() {
    return this.billingService.getBillingStats();
  }


  @UseGuards(AdminAuthGuard)
  @Get(':id')
  @ApiOperation({ summary: 'Get billing record by ID' })
  @ApiResponse({ status: 404, description: 'Billing record not found' })
  findOne(@Param('id') id: string) {
    return this.billingService.findOne(id);
  }


  @UseGuards(AdminAuthGuard)
  @Patch(':id')
  @ApiOperation({ summary: 'Update billing record' })
  update(@Param('id') id: string, @Body() updateBillingDto: UpdateBillingDto) {
    return this.billingService.update(id, updateBillingDto);
  }

  @UseGuards(AdminAuthGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete billing record' })
  remove(@Param('id') id: string) {
    return this.billingService.remove(id);
  }
  @UseGuards(AdminAuthGuard)

  @Post(':id/restore')
  @ApiOperation({ summary: 'Restore soft deleted billing record' })
  restore(@Param('id') id: string) {
    return this.billingService.restore(id);
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id/process-payment')
  @ApiOperation({ summary: 'Process payment for billing record' })
  @ApiResponse({ status: 200, description: 'Payment processed successfully' })
  processPayment(
    @Param('id') id: string,
    @Body() paymentData: { amount: number; paymentMethod: any }
  ) {
    return this.billingService.processPayment(id, paymentData);
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id/failed-payment')
  @ApiOperation({ summary: 'Handle failed payment' })
  handleFailedPayment(@Param('id') id: string) {
    return this.billingService.handleFailedPayment(id);
  }

  @UseGuards(AdminAuthGuard)
  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel subscription' })
  cancelSubscription(
    @Param('id') id: string,
    @Body() body: { reason?: string }
  ) {
    return this.billingService.cancelSubscription(id, body.reason);
  }

  @UseGuards(AdminAuthGuard)
  @Get('reports/expired-trials')
  @ApiOperation({ summary: 'Get expired trial accounts' })
  getExpiredTrials() {
    return this.billingService.getExpiredTrials();
  }

  @UseGuards(AdminAuthGuard)
  @Get('reports/upcoming-renewals')
  @ApiOperation({ summary: 'Get upcoming renewals' })
  getUpcomingRenewals(@Query('days') days: string) {
    const daysNumber = days ? parseInt(days) : 7;
    return this.billingService.getUpcomingRenewals(daysNumber);
  }

  @UseGuards(AdminAuthGuard)
  @Get('reports/active-subscriptions')
  @ApiOperation({ summary: 'Get active subscriptions' })
  getActiveSubscriptions() {
    return this.billingService.getActiveSubscriptions();
  }

  @UseGuards(AdminAuthGuard)
  @Get('reports/overdue-payments')
  @ApiOperation({ summary: 'Get overdue payments' })
  getOverduePayments() {
    return this.billingService.getOverduePayments();
  }


  @UseGuards(AdminAuthGuard)
  @Post(':id/send-reminder')
  @ApiOperation({ summary: 'Send payment reminder to lab' })
  async sendReminder(@Param('id') id: string) {
    // This method needs to be implemented in service
    const billing = await this.billingService.findOne(id);
    // TODO: Implement email service integration
    return {
      message: `Payment reminder sent to ${(billing.lab as any).name}`,
      lab: (billing.lab as any).name,
      email: (billing.lab as any).email
    };
  }


}
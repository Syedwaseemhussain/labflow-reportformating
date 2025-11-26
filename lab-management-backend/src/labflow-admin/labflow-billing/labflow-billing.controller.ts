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
  HttpCode 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { LabflowBillingService } from './labflow-billing.service';
import { CreateBillingDto } from './dto/create-billing.dto';
import { UpdateBillingDto } from './dto/update-billing.dto';
import { BillingQueryDto } from './dto/billing-query.dto';

@ApiTags('billing')
@ApiBearerAuth()
@Controller('billing')
export class LabflowBillingController {
  constructor(private readonly billingService: LabflowBillingService) {}

  @Post()
  @ApiOperation({ summary: 'Create new billing record' })
  @ApiResponse({ status: 201, description: 'Billing record created successfully' })
  @ApiResponse({ status: 409, description: 'Billing record already exists for this lab' })
  create(@Body() createBillingDto: CreateBillingDto) {
    return this.billingService.create(createBillingDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all billing records with pagination and filtering' })
  findAll(@Query() query: BillingQueryDto) {
    return this.billingService.findAll(query);
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get billing statistics and revenue data' })
  getStats() {
    return this.billingService.getBillingStats();
  }

  @Get('lab/:labId')
  @ApiOperation({ summary: 'Get billing record by Lab ID' })
  @ApiResponse({ status: 404, description: 'Billing record not found' })
  findByLabId(@Param('labId') labId: string) {
    console.log(labId);
    return this.billingService.findByLabId(labId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get billing record by ID' })
  @ApiResponse({ status: 404, description: 'Billing record not found' })
  findOne(@Param('id') id: string) {
    return this.billingService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update billing record' })
  update(@Param('id') id: string, @Body() updateBillingDto: UpdateBillingDto) {
    return this.billingService.update(id, updateBillingDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete billing record' })
  remove(@Param('id') id: string) {
    return this.billingService.remove(id);
  }

  @Post(':id/restore')
  @ApiOperation({ summary: 'Restore soft deleted billing record' })
  restore(@Param('id') id: string) {
    return this.billingService.restore(id);
  }

  @Post(':id/process-payment')
  @ApiOperation({ summary: 'Process payment for billing record' })
  @ApiResponse({ status: 200, description: 'Payment processed successfully' })
  processPayment(
    @Param('id') id: string, 
    @Body() paymentData: { amount: number; paymentMethod: any }
  ) {
    return this.billingService.processPayment(id, paymentData);
  }

  @Post(':id/failed-payment')
  @ApiOperation({ summary: 'Handle failed payment' })
  handleFailedPayment(@Param('id') id: string) {
    return this.billingService.handleFailedPayment(id);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel subscription' })
  cancelSubscription(
    @Param('id') id: string, 
    @Body() body: { reason?: string }
  ) {
    return this.billingService.cancelSubscription(id, body.reason);
  }

  @Get('reports/expired-trials')
  @ApiOperation({ summary: 'Get expired trial accounts' })
  getExpiredTrials() {
    return this.billingService.getExpiredTrials();
  }

  @Get('reports/upcoming-renewals')
  @ApiOperation({ summary: 'Get upcoming renewals' })
  getUpcomingRenewals(@Query('days') days: string) {
    const daysNumber = days ? parseInt(days) : 7;
    return this.billingService.getUpcomingRenewals(daysNumber);
  }

  @Get('reports/active-subscriptions')
  @ApiOperation({ summary: 'Get active subscriptions' })
  getActiveSubscriptions() {
    return this.billingService.getActiveSubscriptions();
  }

  @Get('reports/overdue-payments')
  @ApiOperation({ summary: 'Get overdue payments' })
  getOverduePayments() {
    return this.billingService.getOverduePayments();
  }

  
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

  @Post(':id/generate-invoice')
  @ApiOperation({ summary: 'Generate invoice for billing record' })
  async generateInvoice(@Param('id') id: string) {
    // This method needs to be implemented in service
    const billing = await this.billingService.findOne(id);
    return { 
      message: 'Invoice generated successfully',
      invoiceNumber: billing.invoiceNumber,
      downloadUrl: `/invoices/${billing.invoiceNumber}.pdf` // Placeholder
    };
  }
}
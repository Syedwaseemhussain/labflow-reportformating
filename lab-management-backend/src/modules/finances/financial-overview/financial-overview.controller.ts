import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { FinanceService } from './financial-overview.service';
import { FinancialOverviewDto } from './dto/financial-overview.dto';
import { AuthGuard } from '@nestjs/passport';

@Controller('finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @UseGuards(AuthGuard('jwt'))
  @Get('overview')
  async getFinancialOverview(
      @Query('labId') labId: string,
      @Query('startDate') startDate?: string,
      @Query('endDate') endDate?: string
  ) {
      return this.financeService.getFinancialOverview(
          labId,
          startDate ? new Date(startDate) : undefined,
          endDate ? new Date(endDate) : undefined
      );
  }
}

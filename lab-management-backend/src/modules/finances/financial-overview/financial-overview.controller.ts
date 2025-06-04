import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { FinanceService } from './financial-overview.service';
import { FinancialOverviewDto } from './dto/financial-overview.dto';
import { AuthGuard } from '@nestjs/passport';

@Controller('finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @UseGuards(AuthGuard('jwt'))
  @Get('overview')
  async getOverview( @Req() req): Promise<FinancialOverviewDto[]> {
    // ✅ Optionally: if labId comes from token instead of query
    const resolvedLabId =  req.user.labId;
    return this.financeService.getFinancialOverview(resolvedLabId);
  }
}

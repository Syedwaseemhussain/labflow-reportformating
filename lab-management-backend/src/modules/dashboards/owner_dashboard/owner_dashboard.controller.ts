import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { OwnerDashboardService } from './owner_dashboard.service';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { CurrentUser } from '@modules/authentication/auth/current-user.decorator';
import { OwnerDashboardStatsDto } from './dto/get-owner-dashboard-stats.dto';

@Controller('dashboard/owner')
@UseGuards(JwtAuthGuard)
export class OwnerDashboardController {
  constructor(private readonly dashboardService: OwnerDashboardService) { }

  @Get('overview')
  async getStats(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @CurrentUser() user: any
  ): Promise<OwnerDashboardStatsDto> {
    return this.dashboardService.getOwnerDashboardStats(user.labId, startDate, endDate);
  }

  @Get('chart')
  async getRevenueChart(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @CurrentUser() user: any
  ) {
    return this.dashboardService.getRevenueChart(user.labId, startDate, endDate);
  }

  //---------------------Daily Summary----------------
  @Get('daily-summary')
  async getDailySummary(@CurrentUser() user: any, @Query('date') date?: string) {
    return this.dashboardService.getDailySummary(user.labId, date);
  }

  

}

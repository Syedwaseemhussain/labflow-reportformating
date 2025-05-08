import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { OwnerDashboardService } from './owner_dashboard.service';
import { JwtAuthGuard } from '@/auth/jwt-auth.guard';
import { CurrentUser } from '@/auth/current-user.decorator';
import { OwnerDashboardStatsDto } from './dto/get-owner-dashboard-stats.dto';

@Controller('dashboard/owner')
@UseGuards(JwtAuthGuard)
export class OwnerDashboardController {
  constructor(private readonly dashboardService: OwnerDashboardService) {}

  @Get('overview')
  async getStats(
    @Query('period') period: string = 'week',
    @CurrentUser() user: any
  ): Promise<OwnerDashboardStatsDto> {
    return this.dashboardService.getOwnerDashboardStats(user.labId, period);
  }

  @Get('chart')
  async getRevenueChart(@Query('period') period: string, @CurrentUser() user: any  )
  {
    return this.dashboardService.getRevenueChart(user.labId, period);
  }

}

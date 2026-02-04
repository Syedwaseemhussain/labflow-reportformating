import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { FinanceService } from './financial-overview.service';
import { FinancialOverviewDto } from './dto/financial-overview.dto';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { RequirePermissions } from '@/shared/common/decorators/require-permission.decorator';

@Controller('finance')
export class FinanceController {
    constructor(private readonly financeService: FinanceService) { }

    @Get('overview')
    @UseGuards(JwtAuthGuard, PermissionsGuard)
    @RequirePermissions(['view_financial_overview'])
    async getFinancialOverview(
        @Req() req: any,
        @Query('startDate') startDate?: string,
        @Query('endDate') endDate?: string
    ) {
        const labId = req.user.labId;
        return this.financeService.getFinancialOverview(
            labId,
            startDate ? new Date(startDate) : undefined,
            endDate ? new Date(endDate) : undefined
        );
    }
}

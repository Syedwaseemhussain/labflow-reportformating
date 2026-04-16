import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';
import { AdminAuditService } from './admin-audit.service';
import { AuditLogQueryDto } from './dto/audit-log-query.dto';

@UseGuards(AdminAuthGuard)
@Controller('admin/audit')
export class AdminAuditController {
  constructor(private readonly auditService: AdminAuditService) {}

  @Get('logs')
  async getAuditLogs(@Query() query: AuditLogQueryDto) {
    return this.auditService.getAuditLogs({
      page: query.page ? parseInt(query.page, 10) : 1,
      limit: query.limit ? parseInt(query.limit, 10) : 20,
      labId: query.labId,
      action: query.action,
      startDate: query.startDate,
      endDate: query.endDate,
    });
  }
}

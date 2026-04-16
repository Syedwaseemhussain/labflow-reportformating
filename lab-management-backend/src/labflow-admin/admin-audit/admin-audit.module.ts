import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminAuditLog, AdminAuditLogSchema } from './schemas/admin-audit-log.schema';
import { AdminAuditService } from './admin-audit.service';
import { AdminAuditController } from './admin-audit.controller';
import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';
import { AdminJwtStrategy } from '../admin_auth/strategies/admin-jwt.strategy';
import { AdminUser, AdminUserSchema } from '../admin_auth/schemas/admin-user.schema';
import { AdminRole, AdminRoleSchema } from '../admin_auth/schemas/admin-role.schema';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: AdminAuditLog.name, schema: AdminAuditLogSchema, collection: 'admin_audit_logs' },
        { name: AdminUser.name, schema: AdminUserSchema, collection: 'adminusers' },
        { name: AdminRole.name, schema: AdminRoleSchema, collection: 'adminroles' },
      ],
      'labflow_admin',
    ),
  ],
  controllers: [AdminAuditController],
  providers: [AdminAuditService, AdminAuthGuard, AdminJwtStrategy],
  exports: [AdminAuditService],
})
export class AdminAuditModule {}

import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { LabUsage, LabUsageSchema } from './schemas/lab-usage.schema';
import { LabUsageService } from './lab-usage.service';
import { LabUsageController } from './lab-usage.controller';
import { LabUsageCron } from './cron/lab-usage.cron';
import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';
import { AdminJwtStrategy } from '../admin_auth/strategies/admin-jwt.strategy';
import { AdminUser, AdminUserSchema } from '../admin_auth/schemas/admin-user.schema';
import { AdminRole, AdminRoleSchema } from '../admin_auth/schemas/admin-role.schema';

@Module({
  imports: [
    // Usage stats collection in admin DB
    MongooseModule.forFeature(
      [
        { name: LabUsage.name, schema: LabUsageSchema },
        { name: AdminUser.name, schema: AdminUserSchema, collection: 'adminusers' },
        { name: AdminRole.name, schema: AdminRoleSchema, collection: 'adminroles' },
      ],
      'labflow_admin',
    ),
    // No feature module imports needed — service uses @InjectConnection() for raw DB access
  ],
  controllers: [LabUsageController],
  providers: [LabUsageService, LabUsageCron, AdminAuthGuard, AdminJwtStrategy],
  exports: [LabUsageService],
})
export class LabUsageModule { }

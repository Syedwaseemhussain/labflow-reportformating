import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Lab, LabSchema } from '@/modules/laboratories/labs/schemas/labs.schema';
import { LabsDataService } from './labs_data.service';
import { LabsDataController } from './labs_data.controller';
import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';
import { AdminJwtStrategy } from '../admin_auth/strategies/admin-jwt.strategy';
import { AdminUser, AdminUserSchema } from '../admin_auth/schemas/admin-user.schema';
import { AdminRole, AdminRoleSchema } from '../admin_auth/schemas/admin-role.schema';
import { LabSettings, LabSettingsSchema } from '@/modules/laboratories/lab-settings/schemas/lab-settings.schema';
import { Billing, BillingSchema } from '../labflow-billing/schema/billing.schema';
import { Role, RoleSchema } from '@/modules/user-management/roles/schemas/role.schema';
import { User, UserSchema } from '@/modules/user-management/users/schemas/user.schema';
import { RolesService } from '@/modules/user-management/roles/roles.service';
import { PermissionsModule } from '@/modules/user-management/permissions/permissions.module';
import { AdminAuditModule } from '../admin-audit/admin-audit.module';

@Module({
    imports: [
        // ⚙️ Admin database models
        MongooseModule.forFeature(
            [
                { name: AdminUser.name, schema: AdminUserSchema, collection: 'adminusers' },
                { name: AdminRole.name, schema: AdminRoleSchema, collection: 'adminroles' },
                { name: Billing.name, schema: BillingSchema, collection: 'billings' }
            ],
            'labflow_admin',
        ),

        // 🧪 Lab model (default connection)
        MongooseModule.forFeature(
            [
                { name: Lab.name, schema: LabSchema },
                { name: LabSettings.name, schema: LabSettingsSchema },
                { name: Role.name, schema: RoleSchema },
                { name: User.name, schema: UserSchema }
            ]),
            PermissionsModule,
            AdminAuditModule,
    ],
    controllers: [LabsDataController],
    providers: [LabsDataService, RolesService, AdminAuthGuard, AdminJwtStrategy],
    exports: [LabsDataService],
})
export class LabsDataModule { }

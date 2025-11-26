// src/labflow-admin/admin_auth/admin-auth.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminAuthService } from './admin_auth.service';
import { AdminAuthController } from './admin_auth.controller';
import { AdminJwtStrategy } from './strategies/admin-jwt.strategy';
import { AdminAuthGuard } from './strategies/admin-auth.guard';
import { AdminUserSchema } from './schemas/admin-user.schema';
import { AdminRoleSchema } from './schemas/admin-role.schema';

@Module({
  imports: [
    MongooseModule.forFeature(
      [
        { name: 'AdminUser', schema: AdminUserSchema },
        { name: 'AdminRole', schema: AdminRoleSchema },
      ],
      'labflow_admin',
    ),
    JwtModule.register({
      secret: process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET || 'change_this_secret',
      signOptions: { expiresIn: process.env.ADMIN_JWT_EXPIRY || '7d' },
    }),
  ],
  controllers: [AdminAuthController],
  providers: [AdminAuthService, AdminJwtStrategy, AdminAuthGuard],
  exports: [AdminAuthService],
})
export class AdminAuthModule { }

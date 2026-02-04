import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '@modules/user-management/users/users.module';
import { JwtStrategy } from './jwt.strategy';
import { LabsModule } from '@modules/laboratories/labs/labs.module';
import { AdminAuthModule } from '@/labflow-admin/admin_auth/admin_auth.module';
import { AdminUser, AdminUserSchema } from '@/labflow-admin/admin_auth/schemas/admin-user.schema';
import { MongooseModule } from '@nestjs/mongoose';
import { SessionModule } from './session.module';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthCronService } from './auth.cron';


@Module({
  imports: [
    UsersModule, // ✅ KEEP this
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: {
        expiresIn: process.env.JWT_ACCESS_EXPIRES
      },

    }),

    MongooseModule.forFeature([
      { name: AdminUser.name, schema: AdminUserSchema }],
      'labflow_admin',
    ),

    SessionModule, 
    LabsModule,
    AdminAuthModule,
  ],
  providers: [AuthService, JwtStrategy,  AuthCronService, ],
  controllers: [AuthController],
})
export class AuthModule { }

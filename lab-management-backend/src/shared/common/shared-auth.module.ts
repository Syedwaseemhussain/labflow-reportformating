// src/shared/common/shared-auth.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PatientJwtAuthGuard } from './guards/patient-jwt-auth.guard';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { TenantModule } from './tenant/tenant.module';
import { APP_GUARD } from '@nestjs/core';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1d' },
    }),
    TenantModule,
  ],
  providers: [
    PatientJwtAuthGuard,
    JwtAuthGuard,
    // {
    //   provide: APP_GUARD,
    //   useClass: JwtAuthGuard,
    // },
  ],
  exports: [PatientJwtAuthGuard, JwtModule, TenantModule,],
})
export class SharedAuthModule { }



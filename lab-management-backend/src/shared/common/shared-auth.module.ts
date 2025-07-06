// src/shared/common/shared-auth.module.ts
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PatientJwtAuthGuard } from './guards/patient-jwt-auth.guard';
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1d' },
    }),
  ],
  providers: [PatientJwtAuthGuard, JwtAuthGuard],
    exports: [PatientJwtAuthGuard, JwtAuthGuard, JwtModule],
})
export class SharedAuthModule {}

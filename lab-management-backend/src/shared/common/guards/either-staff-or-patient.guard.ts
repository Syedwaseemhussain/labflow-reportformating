// src/modules/common/guards/either-staff-or-patient.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { JwtAuthGuard } from '@/modules/authentication/auth/jwt-auth.guard';
import { PatientJwtAuthGuard } from '@/shared/common/guards/patient-jwt-auth.guard';

@Injectable()
export class EitherStaffOrPatientGuard implements CanActivate {
  private readonly logger = new Logger(EitherStaffOrPatientGuard.name);

  constructor(
    private readonly staffGuard: JwtAuthGuard,
    private readonly patientGuard: PatientJwtAuthGuard,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 1) Try staff guard
    try {
      const isStaff = await this.staffGuard.canActivate(context);
      if (isStaff) {
        this.logger.debug('Access granted by staff guard');
        return true;
      }
    } catch (err) {
      this.logger.debug('Staff guard failed, trying patient guard');
    }

    // 2) Try patient guard
    try {
      const isPatient = await this.patientGuard.canActivate(context);
      if (isPatient) {
        this.logger.debug('Access granted by patient guard');
        return true;
      }
    } catch (err) {
      this.logger.debug('Patient guard failed');
    }

    // 3) Neither passed
    throw new ForbiddenException('Access denied: staff or patient credentials required');
  }
}

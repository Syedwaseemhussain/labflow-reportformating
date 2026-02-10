// src/modules/patient-access/guards/patient-jwt-auth.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

export interface PatientJwtPayload {
  sub: string;        // patientId ONLY
  labId: string;
  typ: 'patient';
  aud: 'labflow_patient';
  iat?: number;
  exp?: number;
}

export interface PatientRequestUser {
  id: string;         // patientId
  labId: string;
  role: 'patient';
}

@Injectable()
export class PatientJwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) { }

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();

    // 1️⃣ Prefer cookie
    const cookieToken = req.cookies?.patient_access;

    // 2️⃣ Fallback: header token (QR / first visit only)
    const headerToken =
      typeof req.headers?.authorization === 'string' &&
        req.headers.authorization.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : null;

    const token = cookieToken || headerToken;

    if (!token) {
      throw new UnauthorizedException('Patient session missing');
    }

    let payload: PatientJwtPayload;
    try {
      payload = this.jwtService.verify(token, {
        secret: process.env.PATIENT_JWT_SECRET,
        ignoreExpiration: false,
      });
    } catch {
      throw new UnauthorizedException('Invalid patient session');
    }

    // 🔒 strict claims
    if (
      payload.typ !== 'patient' ||
      payload.aud !== 'labflow_patient' ||
      !payload.sub ||
      !payload.labId
    ) {
      throw new UnauthorizedException('Invalid patient token claims');
    }

    req.user = {
      id: payload.sub,
      labId: payload.labId,
      role: 'patient',
    };

    return true;
  }
}

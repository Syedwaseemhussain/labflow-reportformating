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
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();

    const header = req.headers?.authorization;
    if (!header || typeof header !== 'string' || !header.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authorization header missing or malformed');
    }

    const token = header.slice(7);

    let payload: PatientJwtPayload;
    try {
      payload = this.jwtService.verify<PatientJwtPayload>(token, {
        secret: process.env.PATIENT_JWT_SECRET,   // ✅ separate secret
        ignoreExpiration: false,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired patient token');
    }

    // ✅ STRICT claim checks
    if (
      payload.typ !== 'patient' ||
      payload.aud !== 'labflow_patient' ||
      !payload.sub ||
      !payload.labId
    ) {
      throw new UnauthorizedException('Invalid patient token claims');
    }

    req.user = {
      id: payload.sub,        // patientId
      labId: payload.labId,
      role: 'patient',
    } satisfies PatientRequestUser;

    return true;
  }
}

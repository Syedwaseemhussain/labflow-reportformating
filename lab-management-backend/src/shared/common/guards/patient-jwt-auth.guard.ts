// src/modules/patient-access/guards/patient-jwt-auth.guard.ts
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService, JwtVerifyOptions } from '@nestjs/jwt';

export interface PatientJwtPayload {
  patientId?: string;
  labId: string;
  sub?: string;
  iat?: number;
  exp?: number;
}

export interface PatientRequestUser {
  id: string;
  labId: string;
  role: 'patient';
}

@Injectable()
export class PatientJwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    console.log("✅ JWT_SECRET in Guard:", process.env.JWT_SECRET);

    const req = context.switchToHttp().getRequest();
    const header = req.headers?.authorization;
    if (!header || typeof header !== 'string' || !header.startsWith('Bearer ')) {
      console.log("❌ No or malformed Authorization header", header);
      throw new UnauthorizedException('Authorization header missing or malformed');
    }

    const token = header.slice(7);
    let payload: PatientJwtPayload;
    const opts: JwtVerifyOptions = { secret: process.env.JWT_SECRET, ignoreExpiration: false };

    try {
      payload = this.jwtService.verify<PatientJwtPayload>(token, opts);
      console.log("✅ JWT payload in Guard:", payload); // <-- ADD THIS
    } catch (err) {
      console.log("❌ JWT verify failed:", (err as Error).message); // <-- ADD THIS
      throw new UnauthorizedException(
        (err as Error).message || 'Invalid or expired patient token',
      );
    }

    const patientId = payload.patientId || payload.sub;
    if (!patientId || !payload.labId) {
      console.log("❌ Token missing required claims:", payload); // <-- ADD THIS
      throw new UnauthorizedException('Token missing required claims');
    }

    const user: PatientRequestUser = {
      id: patientId,
      labId: payload.labId,
      role: 'patient',
    };
    req.user = user;

    console.log("🟢 PatientJwtAuthGuard: req.user set as", req.user); // <-- ADD THIS

    return true;
  }

}
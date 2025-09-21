// src/modules/authentication/auth/jwt-auth.guard.ts
import {
  Injectable,
  ExecutionContext,
  CanActivate,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

export interface StaffRequestUser {
  id: string;
  labId: string;
  labShortCode?: string;
  labName?: string;
  roles: string[];
  role: string;
}

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') implements CanActivate {
  // Ensure any thrown error from Passport is converted to UnauthorizedException
  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      await super.canActivate(context);
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or missing staff token');
    }
  } 
  handleRequest<TUser = any>(err: any, user: any, info: any, context: ExecutionContext, status?: any): TUser {
    //console.log(user);

    // Handle Passport errors or missing user
    if (err || !user) {
      const message = info?.message || 'Invalid or missing staff token';
      throw new UnauthorizedException(message);
    }

    // Validate that the JWT payload has the required claims
    const { _id, labId, role, permissions, labShortCode, labName } = user;

    // ✅ EXTRA SECURITY: Validate superadmin role properly
    if (role === 'superadmin') {
      // Verify that superadmin actually has super_admin_access permission
      const hasSuperAdminAccess = permissions && permissions.includes('super_admin_access');
      if (!hasSuperAdminAccess) {
        throw new UnauthorizedException('Insufficient permissions for superadmin access');
      }

      const req = context.switchToHttp().getRequest();
      req.user = {
        _id: _id.toString(),
        labId: null, // ✅ Explicitly set to null for superadmin
        labShortCode: null,
        labName: null,
        roles: permissions,
        role: role,
      };
      return req.user;
    }

    if (!_id || !labId || !permissions || !Array.isArray(permissions)) {
      throw new UnauthorizedException('JWT payload missing required staff claims');
    }

    // Normalize into req.user
    const req = context.switchToHttp().getRequest();
    req.user = {
      _id: _id.toString(),
      labId: labId.toString(),
      labShortCode: labShortCode,
      labName: labName,
      roles: permissions,
      role: role as string,
    };

    return req.user;
  }
}

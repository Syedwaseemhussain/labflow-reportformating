import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
  Logger
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class AdminAuthGuard extends AuthGuard('admin-jwt') {
  private readonly logger = new Logger(AdminAuthGuard.name);

  handleRequest(err, user) {
    if (err || !user) {
      throw new UnauthorizedException('Invalid or missing admin token');
    }

    // Extract role info directly from validated token
    const { roleName, permissions } = user;

    if (roleName !== 'superadmin') {
      this.logger.warn('❌ Not a superadmin');
      throw new ForbiddenException('Super admin access required');
    }

    if (!permissions.includes('super_admin_access')) {
      this.logger.warn('❌ Missing super_admin_access permission');
      throw new ForbiddenException('Insufficient permissions');
    }

    this.logger.log('✅ SuperAdmin access granted');
    return user;
  }
}

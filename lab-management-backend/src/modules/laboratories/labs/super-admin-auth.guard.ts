import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '@modules/user-management/users/schemas/user.schema';

@Injectable()
export class SuperAdminAuthGuard implements CanActivate {
  private readonly logger = new Logger(SuperAdminAuthGuard.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    this.logger.log('🟡 SuperAdminAuthGuard executing');

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      this.logger.warn('❌ req.user missing');
      throw new UnauthorizedException('Authentication required');
    }

    // Fresh user fetch for safety (optional, if you want DB fresh check)
    const dbUser = await this.userModel.findById(user._id).populate('role').exec();
    if (!dbUser) {
      this.logger.warn('❌ User not found in DB');
      throw new UnauthorizedException('User not found');
    }

    const userRole = (dbUser.role as any)?.name || user.role;
    const permissions = (dbUser.role as any)?.permissions || user.permissions || [];

    if (userRole !== 'superadmin') {
      this.logger.warn('❌ Not a superadmin');
      throw new UnauthorizedException('Super admin access required');
    }
    if (!permissions.includes('super_admin_access')) {
      this.logger.warn('❌ Missing super_admin_access permission');
      throw new UnauthorizedException('Insufficient permissions');
    }

    this.logger.log('✅ SuperAdmin access granted');
    return true;
  }
}

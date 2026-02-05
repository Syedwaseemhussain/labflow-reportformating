import { PermissionsService } from "@/modules/user-management/permissions/permissions.service";
import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Logger } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PermissionOptions, PERMISSIONS_KEY } from "../decorators/require-permission.decorator";

@Injectable()
export class PermissionsGuard implements CanActivate {
  private readonly logger = new Logger(PermissionsGuard.name);

  constructor(
    private reflector: Reflector,
    private permissionsService: PermissionsService,
  ) { }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    this.logger.debug('Permission check triggered');
    // 1️⃣ Get required permissions
    const permOpts = this.reflector.getAllAndOverride<PermissionOptions>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    // console.log('📋 Required permissions:', permOpts?.permissions);


    // 2️⃣ If no permissions required → ALLOW
    if (!permOpts || permOpts.permissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // console.log('👤 User object:', {
    //   id: user?.id,
    //   email: user?.email,
    //   role: user?.role,
    //   labId: user?.labId,
    //   permissions: user?.permissions?.length
    // });

    // 3️⃣ ✅ SUPERADMIN CHECK (CORRECT WAY)
    if (user?.permissions?.includes('super_admin_access')) {
      this.logger.debug(`✅ SuperAdmin ${user.email} bypassed`);
      return true;
    }

    // 4️⃣ ❌ REMOVE isPrimary CHECK COMPLETELY!
    // isPrimary wale user bhi RBAC ke through jaayein

    // 5️⃣ Identity check
    const userId = user?.id || user?._id;
    if (!userId || !user?.labId) {
      throw new ForbiddenException('User identity missing');
    }

    // 6️⃣ RBAC check via service (Owner handled INSIDE service)
    const mode = permOpts.mode ?? 'ALL';
    const hasPermission = await this.permissionsService.hasPermissions(
      userId,
      user.labId,
      permOpts.permissions,
      mode === 'ALL',
    );

    if (!hasPermission) {
      this.logger.warn(
        `Permission denied: user=${userId}, lab=${user.labId}, required=[${permOpts.permissions.join(', ')}]`
      );
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}

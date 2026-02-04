// src/common/decorators/require-permission.decorator.ts
import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'required_permissions';

export type PermissionMode = 'ALL' | 'ANY';

export interface PermissionOptions {
    permissions: string[];
    mode?: PermissionMode; // default ALL
}

/**
 * Usage:
 * @RequirePermissions(['patients.read', 'patients.update'])
 * @RequirePermissions({ permissions: ['reports.view'], mode: 'ANY' })
 */
export const RequirePermissions = (
    perms: string[] | PermissionOptions,
) => {
    const options: PermissionOptions = Array.isArray(perms)
        ? { permissions: perms, mode: 'ALL' }
        : { mode: 'ALL', ...perms };

    return SetMetadata(PERMISSIONS_KEY, options);
};

// permissions/permissions.service.ts

import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Model, Types } from 'mongoose';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class PermissionsService {
    private readonly logger = new Logger(PermissionsService.name);

    private permissionPromiseMap = new Map<string, Promise<string[]>>();

    constructor(
        @InjectModel(User.name) private userModel: Model<UserDocument>,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
    ) { }

    /**
     * ✅ Get user permissions from cache or DB
     * Returns ['*'] for Owner/SuperAdmin, actual permissions for others
     */
    async getUserPermissions(userId: string, labId: string): Promise<string[]> {
        const cacheKey = `perms:${labId}:${userId}`;

        // 1️⃣ Try cache first
        const cached = await this.cacheManager.get<string[]>(cacheKey);
        if (cached) {
            this.logger.debug(`Cache hit for user ${userId}`);
            return cached;
        }

        // 2️⃣ ✅ SINGLEFLIGHT: Check for in-flight requests
        if (this.permissionPromiseMap.has(cacheKey)) {
            this.logger.debug(`Collapsing parallel request for user ${userId}`);
            return this.permissionPromiseMap.get(cacheKey)!;
        }

        // 3️⃣ Fetch from DB (Wrapped in a promise to memoize)
        const permissionPromise = (async () => {
            try {
                return await this.fetchPermissionsFromDb(userId, labId, cacheKey);
            } finally {
                this.permissionPromiseMap.delete(cacheKey);
            }
        })();

        this.permissionPromiseMap.set(cacheKey, permissionPromise);
        return permissionPromise;
    }

    private async fetchPermissionsFromDb(userId: string, labId: string, cacheKey: string): Promise<string[]> {
        // Fetch from DB with proper field names
        const user = await this.userModel
            .findOne({
                _id: new Types.ObjectId(userId),
                lab: new Types.ObjectId(labId),
                status: 'active', // ✅ Correct field name (not isActive)
            })
            .select('role') // ✅ Minimal fields
            .populate({
                path: 'role',
                select: 'permissions lab name', // ✅ Correct field names (lab not labId)
            })
            .lean();

        // 3️⃣ User not found or inactive - NO CACHING
        if (!user) {
            this.logger.warn(
                `Permission denied: User ${userId} not found or inactive in lab ${labId}`,
            );
            return []; // ✅ No cache for empty results
        }

        // 4️⃣ Check role exists
        const role = user.role as any;

        if (!role) {
            this.logger.warn(`Permission denied: User ${userId} has no role assigned`);
            return []; // ✅ No cache
        }

        // 5️⃣ Owner wildcard - NO CACHING
        if (role.name === 'Owner') {
            await this.cacheManager.set(cacheKey, ['*'], 600);
            this.logger.debug(`User ${userId} is Owner - granting wildcard`);
            return ['*'];
        }

        // 6️⃣ Lab isolation check
        if (String(role.lab) !== String(labId)) {
            this.logger.error(
                `SECURITY VIOLATION: User ${userId} role belongs to lab ${role.lab}, requested ${labId}`,
            );
            return []; // ✅ No cache
        }

        // 7️⃣ Cache ONLY valid permissions
        const permissions = role.permissions ?? [];

        // ✅ Cache for 10 minutes
        await this.cacheManager.set(cacheKey, permissions, 600);

        this.logger.debug(
            `Cached ${permissions.length} permissions for user ${userId}`,
        );

        return permissions;
    }

    /**
     * ✅ Check if user has required permissions
     * Supports wildcard (*) for Owner role
     */
    async hasPermissions(
        userId: string,
        labId: string,
        required: string[],
        requireAll = true,
    ): Promise<boolean> {
        const perms = await this.getUserPermissions(userId, labId);

        // ✅ Wildcard check (Owner has all permissions)
        if (perms.includes('*')) {
            return true;
        }

        // ✅ Empty permissions = no access
        if (perms.length === 0) {
            return false;
        }

        // ✅ Check required permissions
        if (requireAll) {
            return required.every((p) => perms.includes(p));
        } else {
            return required.some((p) => perms.includes(p));
        }
    }

    /**
     * ✅ Invalidate cache when user permissions change
     */
    async invalidateUserCache(userId: string, labId: string): Promise<void> {
        const cacheKey = `perms:${labId}:${userId}`;
        await this.cacheManager.del(cacheKey);
        this.logger.log(`Invalidated cache for user ${userId}`);
    }

    /**
     * ✅ Invalidate cache for all users with a specific role
     * Called when role permissions are updated
     */
    async invalidateRoleCache(roleId: string, labId: string): Promise<void> {
        const users = await this.userModel
            .find({
                role: roleId,
                lab: labId, // ✅ Correct field name
                status: 'active',
            })
            .select('_id')
            .lean();

        const invalidations = users.map((u) =>
            this.invalidateUserCache(u._id.toString(), labId),
        );

        await Promise.all(invalidations);

        this.logger.log(
            `Invalidated permission cache for ${users.length} users in role ${roleId}`,
        );
    }
}
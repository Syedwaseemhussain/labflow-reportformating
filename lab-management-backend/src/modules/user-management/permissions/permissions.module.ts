// permissions/permissions.module.ts

import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Role, RoleSchema } from '../roles/schemas/role.schema';
import { PermissionsService } from './permissions.service';
import { PermissionsGuard } from '@/shared/common/guards/permissions.guard';
import { CacheModule } from '@nestjs/cache-manager';

@Global()
@Module({
    imports: [
        MongooseModule.forFeature([
            { name: User.name, schema: UserSchema },
            { name: Role.name, schema: RoleSchema },
        ]),
        CacheModule.register({
            ttl: 3600, // 10 minutes default
            max: 1000, // max 1000 items in cache
        }),
    ],
    providers: [PermissionsService, PermissionsGuard],
    exports: [PermissionsService, PermissionsGuard],
})
export class PermissionsModule { }

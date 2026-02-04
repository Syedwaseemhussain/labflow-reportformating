// roles.module.ts
import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';
import { Role, RoleSchema } from './schemas/role.schema';
import { TenantModule } from '@/shared/common/tenant/tenant.module';
import { PermissionsModule } from '../permissions/permissions.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Role.name, schema: RoleSchema }]),
    forwardRef(() => PermissionsModule),],
    
  controllers: [RolesController],
  providers: [RolesService],
  exports: [RolesService, MongooseModule], // optional if used elsewhere
})
export class RolesModule { }

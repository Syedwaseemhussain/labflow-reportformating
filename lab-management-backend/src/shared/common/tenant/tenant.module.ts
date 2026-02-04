// src/shared/common/tenant/tenant.module.ts
import { Module } from '@nestjs/common';
import { TenantContext } from '@/shared/common/tenant/tenant-context.service';

@Module({
    providers: [TenantContext],
    exports: [TenantContext],
})
export class TenantModule { }

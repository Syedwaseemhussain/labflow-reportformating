// src/common/tenant/tenant-context.service.ts
import { Injectable, Scope } from '@nestjs/common';

@Injectable({ scope: Scope.REQUEST })
export class TenantContext {
    private labId: string | null = null;

    setLabId(labId: string) {
        this.labId = labId;
    }

    getLabId(): string {
        if (!this.labId) {
            throw new Error('TenantContext: labId not set');
        }
        return this.labId;
    }
}

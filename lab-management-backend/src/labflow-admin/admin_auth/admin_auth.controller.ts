// src/labflow-admin/admin_auth/admin-auth.controller.ts
import { Controller, Post, Body } from '@nestjs/common';
import { AdminAuthService } from './admin_auth.service';
import { Public } from '@/shared/common/decorators/public.decorator';
import { Throttle } from '@nestjs/throttler';

@Controller('admin/auth')
export class AdminAuthController {
    constructor(private readonly adminAuthService: AdminAuthService) { }

   @Throttle({ default: { limit: 5, ttl: 60 } })
    @Public()
    @Post('refresh-token')
    async refreshAdmin(@Body('refreshToken') refreshToken: string) {
        return this.adminAuthService.refreshAdminToken(refreshToken);
    }

}

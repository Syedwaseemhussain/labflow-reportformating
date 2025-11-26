// src/labflow-admin/admin_auth/admin-auth.controller.ts
import { Controller, Post, Body } from '@nestjs/common';
import { AdminAuthService } from './admin_auth.service';

@Controller('admin/auth')
export class AdminAuthController {
    constructor(private readonly adminAuthService: AdminAuthService) { }

    @Post('refresh-token')
    async refreshAdmin(@Body('refreshToken') refreshToken: string) {
        return this.adminAuthService.refreshAdminToken(refreshToken);
    }

}

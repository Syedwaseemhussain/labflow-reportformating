import {
    Controller,
    Post,
    Get,
    Body,
    Req,
    UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { VersionTrackingService } from './version-tracking.service';
import { TrackVersionDto } from './dto/track-version.dto';
import { JwtAuthGuard } from '@/shared/common/guards/jwt-auth.guard';
import { AdminAuthGuard } from '../admin_auth/strategies/admin-auth.guard';

interface AuthenticatedRequest extends Request {
    user: {
        id: string;
        labId: string;
        sessionType: string;
    };
}


@Controller('version-tracking')
export class VersionTrackingController {
    constructor(
        private readonly versionTrackingService: VersionTrackingService,
    ) { }

    // --------------------------------------------------
    // 🔄 User tracking endpoint (login + interval)
    // --------------------------------------------------
    @Post('track')
    @UseGuards(JwtAuthGuard)
    async trackVersion(
        @Req() req: AuthenticatedRequest,
        @Body() dto: TrackVersionDto,
    ) {
        // 🔒 Only lab sessions can generate tracking
        if (req.user.sessionType !== 'lab') {
            return { status: 'ignored' };
        }

        if (!req.user.labId) {
            throw new Error('Lab session without labId — invalid state');
        }

        await this.versionTrackingService.trackVersion(
            req.user.labId,
            req.user.id,
            dto.version,
            dto.metadata,
        );
        return { status: 'ok' };
    }

    // --------------------------------------------------
    // 👑 SuperAdmin – Version Distribution
    // --------------------------------------------------
    @Get('admin/stats')
    @UseGuards(AdminAuthGuard)
    async getVersionStats() {
        return this.versionTrackingService.getVersionStats();
    }

    // --------------------------------------------------
    // 👑 SuperAdmin – Lab-Level Summary
    // --------------------------------------------------
    @Get('admin/labs')
    @UseGuards(AdminAuthGuard)
    async getLabSummary() {
        return this.versionTrackingService.getLabLevelSummary();
    }

    // --------------------------------------------------
    // 🏢 Lab Version Usage Breakdown
    // --------------------------------------------------
    @Get('lab-version-usage')
    @UseGuards(AdminAuthGuard)
    async getLabVersionUsage() {
        return this.versionTrackingService.getLabVersionUsage();
    }

    // --------------------------------------------------
    // 🏢 Lab Active Users
    // --------------------------------------------------
    @Get('admin/active-now')
    @UseGuards(AdminAuthGuard)
    async getActiveNow() {
        return this.versionTrackingService.getActiveNowCount();
    }
    // --------------------------------------------------
    // 👑 SuperAdmin – Outdated Users
    // --------------------------------------------------
    @Get('admin/outdated')
    @UseGuards(AdminAuthGuard)
    async getOutdated() {
        const currentVersion = process.env.APP_VERSION || '1.0.0';
        return this.versionTrackingService.getOutdatedUsers(currentVersion);
    }
}
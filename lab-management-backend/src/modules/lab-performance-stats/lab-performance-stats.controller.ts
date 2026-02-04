import { Controller, Get, Query, UseGuards, Request, BadRequestException } from "@nestjs/common";
import { LabPerformanceStatsService } from "./lab-performance-stats.service";
import { JwtAuthGuard } from "@/shared/common/guards/jwt-auth.guard";
import { Types } from "mongoose";
import { PermissionsGuard } from "@/shared/common/guards/permissions.guard";
import { RequirePermissions } from "@/shared/common/decorators/require-permission.decorator";

@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("lab-performance-stats")
export class LabPerformanceStatsController {
    constructor(
        private readonly labPerformanceStatsService: LabPerformanceStatsService
    ) { }

    @Get("tests")
    @RequirePermissions(['view_lab_analytics'])
    async getTestsAnalytics(
        @Query("startDate") startDate: string,
        @Query("endDate") endDate: string,
        @Query("page") page = "1",
        @Query("pageSize") pageSize = "10",
        @Request() req: any
    ) {
        const labId =
            req.user?.labId;

        if (!labId) {
            throw new BadRequestException("Lab ID not found in user token");
        }

        // ✅ Pass pagination params to the service
        return this.labPerformanceStatsService.getTestsAnalytics(
            startDate,
            endDate,
            labId,
            Number(page),
            Number(pageSize)
        );
    }


    @Get("referenceID")
    @RequirePermissions(['view_lab_referenceIds'])
    async referenceID(
        @Query("startDate") startDate: string,
        @Query("endDate") endDate: string,
        @Query("page") page = "1",
        @Query("pageSize") pageSize = "10",
        @Request() req: any
    ) {
        const labId =
            req.user?.labId;

        if (!labId) {
            throw new BadRequestException("Lab ID not found in user token");
        }

        // ✅ Pass pagination params to the service
        return this.labPerformanceStatsService.getReferenceStats(
            labId,
            startDate,
            endDate,
            Number(page),
            Number(pageSize)
        );
    }
}

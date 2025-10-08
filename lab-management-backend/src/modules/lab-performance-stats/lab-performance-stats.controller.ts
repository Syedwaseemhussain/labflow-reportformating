import { Controller, Get, Query, UseGuards, Request } from "@nestjs/common";
import { LabPerformanceStatsService } from "./lab-performance-stats.service";
import { JwtAuthGuard } from '@modules/authentication/auth/jwt-auth.guard';
import { Types } from "mongoose";

@UseGuards(JwtAuthGuard)
@Controller("lab-performance-stats")
export class LabPerformanceStatsController {
    constructor(private readonly labPerformanceStatsService: LabPerformanceStatsService) { }

    @Get("tests")
    async getTestsAnalytics(
        @Query("startDate") startDate: string,
        @Query("endDate") endDate: string,
        @Request() req: any
    ) {
        const labId = req.user?.labId || req.user?.lab?._id || req.user?.laboratoryId;
        if (!labId) {
            throw new Error('Lab ID not found in user token');
        }
        return this.labPerformanceStatsService.getTestsAnalytics(startDate, endDate, labId);
    }
}

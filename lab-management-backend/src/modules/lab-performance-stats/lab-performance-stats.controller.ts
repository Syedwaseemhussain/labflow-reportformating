import { Controller, Get, Query, UseGuards, Request, BadRequestException } from "@nestjs/common";
import { LabPerformanceStatsService } from "./lab-performance-stats.service";
import { JwtAuthGuard } from "@modules/authentication/auth/jwt-auth.guard";
import { Types } from "mongoose";

@UseGuards(JwtAuthGuard)
@Controller("lab-performance-stats")
export class LabPerformanceStatsController {
    constructor(
        private readonly labPerformanceStatsService: LabPerformanceStatsService
    ) { }

    @Get("tests")
    async getTestsAnalytics(
        @Query("startDate") startDate: string,
        @Query("endDate") endDate: string,
        @Query("page") page = "1",
        @Query("pageSize") pageSize = "10",
        @Request() req: any
    ) {
        const labId =
            req.user?.labId ;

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
    async referenceID(
        @Query("startDate") startDate: string,
        @Query("endDate") endDate: string,
        @Query("page") page = "1",
        @Query("pageSize") pageSize = "10",
        @Request() req: any
    ) {
        const labId =
            req.user?.labId ;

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

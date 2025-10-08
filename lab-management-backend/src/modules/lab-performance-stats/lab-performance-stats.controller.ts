import { Controller, Get, Query } from "@nestjs/common";
import { LabPerformanceStatsService } from "./lab-performance-stats.service";

@Controller("lab-performance-stats")
export class LabPerformanceStatsController {
  constructor(private readonly labPerformanceStatsService: LabPerformanceStatsService) {}

  // GET /lab-performance-stats/tests?startDate=...&endDate=...
  @Get("tests")
  async getTestsAnalytics(
    @Query("startDate") startDate: string,
    @Query("endDate") endDate: string
  ) {
    return this.labPerformanceStatsService.getTestsAnalytics(startDate, endDate);
  }
}

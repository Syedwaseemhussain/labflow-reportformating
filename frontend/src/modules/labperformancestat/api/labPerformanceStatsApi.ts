// src/modules/lab-performance-stats/api/labPerformanceStatsApi.ts
import { apiClient } from "@/lib/api";

export interface TestAnalyticsParams {
  startDate: string;
  endDate: string;
}

export interface Stats {
  totalTests: number;
  totalRevenue: number;
  avgTestsPerDay: number;
  mostPopularTest: string;
}

export interface TestByType {
  name: string;
  count: number;
  revenue: number;
}

export interface TestDetail {
  testName: string;
  type: string;
  count: number;
  revenue: number;
  avgPrice: number;
}

// Fetch test analytics
export async function fetchTestAnalytics(params: TestAnalyticsParams) {
  const res = await apiClient.get("/lab-performance-stats/tests", { params });
  return res.data as { stats: Stats; testsByType: TestByType[]; testDetails: TestDetail[] };
}

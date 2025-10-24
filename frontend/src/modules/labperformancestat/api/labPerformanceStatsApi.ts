import { apiClient } from "@/lib/api";

export interface TestAnalyticsParams {
  startDate: string;
  endDate: string;
  page?: number;
  pageSize?: number;
}

export interface Stats {
  totalTests: number;
  totalRevenue: number;
  avgTestsPerDay: number;
  mostPopularTest: string;
  pendingTests?: number;
  inProgressTests?: number;
  completedTests?: number;
  cancelledTests?: number;
  completionRate?: number;
  newTestsToday: number;  
  oldPendingCompleted: number;
  oldPendingRemaining: number;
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

// ✅ New: pagination info type
export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalPages: number;
  total: number;
}

// ✅ New: Combined API response type
export interface AnalyticsResponse {
  stats: Stats;
  testsByType: TestByType[];
  testDetails: TestDetail[];
  pagination?: PaginationMeta; // optional for flexibility
}

// ✅ Updated function with explicit return type
export async function fetchTestAnalytics({
  startDate,
  endDate,
  page = 1,
  pageSize = 10,
}: TestAnalyticsParams): Promise<AnalyticsResponse> {
  const res = await apiClient.get("/lab-performance-stats/tests", {
    params: { startDate, endDate, page, pageSize },
  });

  return res.data as AnalyticsResponse;
}

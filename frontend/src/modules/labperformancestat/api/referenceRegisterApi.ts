// src/services/referenceRegisterApi.ts
import { apiClient } from '@/lib/api';

export interface ReferenceRegisterItem {
  referenceId: string;
  patientName: string;
  patientId: string;
  totalTests: number;
  testNames: string[];
  totalAmount: number;
  date: string;
}

export interface ReferenceRegisterResponse {
  data: ReferenceRegisterItem[];
  totalPages: number;
  totalRecords: number;
  currentPage?: number;
  pageSize?: number;
}

export const referenceRegisterApi = {
  async getReferenceRegister(
    startDate: string,
    endDate: string,
    page: number = 1,
    pageSize: number = 20
  ): Promise<ReferenceRegisterResponse> {
    const response = await apiClient.get('/lab-performance-stats/referenceID', {
      params: {
        startDate,
        endDate,
        page,
        pageSize,
      },
    });
    return response.data;
  },

  async getDailySummary(startDate: string, endDate: string) {
    const response = await apiClient.get('/lab-performance-stats/referenceID/daily-summary', {
      params: { startDate, endDate },
    });
    return response.data;
  },
};
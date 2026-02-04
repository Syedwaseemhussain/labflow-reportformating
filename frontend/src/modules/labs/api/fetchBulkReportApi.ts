
import { apiClient } from "@/lib/api";

// Bulk fetch function
export const fetchBulkReports = async (
    reportIds: string[],
    options?: {
        includePreviousResults?: boolean;
        includePaymentInfo?: boolean;
    }
) => {
    try {
        const response = await apiClient.post(
            '/test-results/bulk-fetch-report',
            {
                reportIds,
                includePreviousResults: options?.includePreviousResults ?? true,
                includePaymentInfo: options?.includePaymentInfo ?? true,
            },
        );

        return response.data;
    } catch (error) {
        console.error('Bulk fetch failed:', error);
        throw error;
    }
};
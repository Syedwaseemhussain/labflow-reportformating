import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";

export const useReportsQuery = ({
  page,
  pageSize,
  status,
  search,
  startDate,
  endDate,
}: {
  page: number;
  pageSize: number;
  status: string;
  search: string;
  startDate: string;
  endDate: string;
}) => {
  return useQuery({
    queryKey: [
      "reports",
      page,
      pageSize,
      status,
      search,
      startDate,
      endDate,
    ],

    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
        ...(status !== "all" && { status }),
        ...(search && { search }),
        ...(startDate && { startDate }),
        ...(endDate && { endDate }),
        includePaymentStatus: "true",
      });

      const res = await apiClient.get(
        `/test-results/reports?${params.toString()}`
      );
      return res.data;
    },

    // ✅ v5 replacement for keepPreviousData
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });
};


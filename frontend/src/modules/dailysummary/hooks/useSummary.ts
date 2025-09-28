import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";

export function useSummary(date?: string) {
  return useQuery({
    queryKey: ["daily-summary", date],
    queryFn: async () => {
      const res = await apiClient.get(`/dashboard/owner/daily-summary`, {
        params: { date },
      });
      return res.data;
    },
  });
}

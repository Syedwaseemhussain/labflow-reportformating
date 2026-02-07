// hooks/useTestResults.ts
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export const useTestResults = () => {
  const { user } = useAuth();
  const labId = user?.labId;

  return useQuery({
    queryKey: ["test-results", labId],
    enabled: !!labId, // 🔒 no lab = no fetch
    queryFn: async () => {
      const res = await apiClient.get("/test-results/by-lab");
      return res.data;
    },
    staleTime: 1000 * 60 * 2, // 🧠 2 min cache
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: false,
  });
};

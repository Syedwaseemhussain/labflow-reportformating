// ✅ useTestResults.ts — shared hook for TestManagement & Reports

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";

export const useTestResults = (token: string) => {
  return useQuery(["test-results"], async () => {
    const res = await apiClient.get("/test-results/by-lab", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res.data; // Array<TestResult>
  });
};

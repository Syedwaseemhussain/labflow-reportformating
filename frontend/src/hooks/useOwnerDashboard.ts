import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import type { OwnerDashboard } from "@/types/dashboard";


export function useOwnerDashboard(startDate?: string, endDate?: string) {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token || !startDate || !endDate) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await apiClient.get("/dashboard/owner/overview", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            startDate,
            endDate,
          },
        });
        setData(res.data);
      } catch (error) {
        console.error("❌ Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [startDate, endDate, token]);

  return { data, loading };
}

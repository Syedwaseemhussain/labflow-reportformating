import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import type { OwnerDashboard } from "@/types/dashboard";


export function useOwnerDashboard(startDate?: string, endDate?: string) {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.labId || !startDate || !endDate) return;

    let mounted = true;
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await apiClient.get("/dashboard/owner/overview", {
          params: { startDate, endDate },
        });
        if (mounted) setData(res.data);
      } catch (error) {
        console.error("❌ Failed to fetch dashboard data:", error);
        if (mounted) setData(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchData();
    return () => {
      mounted = false;
    };
  }, [user?.labId, startDate, endDate]);

  return { data, loading };
}

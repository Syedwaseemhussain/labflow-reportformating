// src/hooks/useFilteredData.ts

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export interface FilterParams {
  search?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  [key: string]: any;
}

export function useFilteredData<T = any>(
  endpoint: string,
  filters: FilterParams,
   deps: any[] = [] // ✅ Accept external dependency array
) {
  const { token } = useAuth();
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFilteredData = async () => {
      try {
        setLoading(true);

        const params: any = {};
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined && value !== "" && value !== "all") {
            params[key] = value;
          }
        });

        const res = await apiClient.get(endpoint, {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });

        setData(res.data || []);
      } catch (err) {
        console.error(`❌ Failed to fetch data from ${endpoint}`, err);
      } finally {
        setLoading(false);
      }
    };

    fetchFilteredData();
  }, [JSON.stringify(filters), endpoint, token, ...deps]);

  return { data, loading };
}

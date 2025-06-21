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

// Add this interface to match backend response
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export function useFilteredData<T = any>(
  endpoint: string,
  filters: FilterParams,
  deps: any[] = []
) {
  const { token } = useAuth();
  const [data, setData] = useState<T[]>([]);
  const [total, setTotal] = useState<number>(0); // Add total state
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

        // Handle paginated response structure
        if (res.data && typeof res.data === 'object' && 'data' in res.data) {
          setData(res.data.data || []);
          setTotal(res.data.total || 0);
        }
        // Handle flat array response
        else if (Array.isArray(res.data)) {
          setData(res.data);
          setTotal(res.data.length);
        }
        // Handle other response types
        else {
          setData([]);
          setTotal(0);
        }
      } catch (err) {
        console.error(`❌ Failed to fetch data from ${endpoint}`, err);
      } finally {
        setLoading(false);
      }
    };

    fetchFilteredData();
  }, [JSON.stringify(filters), endpoint, token, ...deps]);

  return { data, total, loading }; // Return total along with data
}
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";

export interface FilterParams {
  search?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  [key: string]: any;
}

function buildParams(filters: FilterParams) {
  const params: Record<string, any> = {};

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "" && value !== "all") {
      params[key] = value;
    }
  }

  return params;
}

export function useFilteredData<T = any>(
  endpoint: string,
  filters: FilterParams,
  deps: any[] = []
) {
  const [data, setData] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchFilteredData = async () => {
      try {
        setLoading(true);
        setError(null);

        const params = buildParams(filters);
        const res = await apiClient.get(endpoint, { params });

        if (Array.isArray(res.data?.data)) {
          setData(res.data.data);
          setTotal(res.data.total ?? 0);
        } else if (Array.isArray(res.data)) {
          setData(res.data);
          setTotal(res.data.length);
        } else {
          setData([]);
          setTotal(0);
        }
      } catch (err) {
        console.error(`❌ Failed to fetch ${endpoint}`, err);
        setError("Failed to load data");
      } finally {
        setLoading(false);
      }
    };

    fetchFilteredData();
  }, [endpoint, ...deps]);

  return { data, total, loading, error };
}

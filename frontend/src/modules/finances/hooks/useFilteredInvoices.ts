import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

interface Filters {
  search?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
}

export function useFilteredInvoices(filters: Filters) {
  const { token } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInvoices = async () => {
      try {
        setLoading(true);

        // ✅ Send only non-empty filter values
        const params: any = {};
        if (filters.search) params.search = filters.search;
        if (filters.status && filters.status !== "all") params.status = filters.status;
        if (filters.startDate) params.startDate = filters.startDate;
        if (filters.endDate) params.endDate = filters.endDate;

        const res = await apiClient.get("/invoices/filter", {
          headers: { Authorization: `Bearer ${token}` },
          params,
        });

        setInvoices(res.data || []);
      } catch (error) {
        console.error("❌ Failed to fetch invoices", error);
      } finally {
        setLoading(false);
      }
    };

    fetchInvoices();
  }, [filters.search, filters.status, filters.startDate, filters.endDate, token]);

  return { invoices, loading };
}

import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/lib/api";

export interface PaymentMethod {
  _id: string;
  name: string;
  description?: string;
  isActive: boolean;
}

export const usePaymentMethods = () => {
  const { token } = useAuth();
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMethods = async () => {
    try {
      const res = await apiClient.get("/invoice/payment-methods", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = Array.isArray(res.data) ? res.data : [];
      setMethods(data);
    } catch (err) {
      console.error("Error fetching payment methods:", err);
      setMethods([]); // fallback to empty list
    } finally {
      setLoading(false);
    }
  };

  const addMethod = async (data: { name: string; description?: string }) => {
    await apiClient.post("/invoice/payment-methods", data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchMethods(); // Refresh after add
  };



  const toggleMethod = async (id: string) => {
    await apiClient.patch(`/invoice/payment-methods/${id}/toggle`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    });
    fetchMethods(); // ✅ refresh after toggle
  };


  useEffect(() => {
    if (token) fetchMethods();
  }, [token]);

  return {
    methods: methods ?? [], // ✅ default to []
    loading,
    addMethod,
    toggleMethod,
    fetchMethods,
  };
};

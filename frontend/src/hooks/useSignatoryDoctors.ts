// hooks/useSignatoryDoctors.ts
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export interface SignatoryDoctor {
  name: string;
  qualification?: string[];
  pmdcNumber?: string;
}

export function useSignatoryDoctors() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState<SignatoryDoctor[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    let mounted = true;
    setLoading(true);
    apiClient
      .get("/labstaff-doctors", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then(res => { if (mounted) setDoctors(res.data || []); })
      .catch(() => { if (mounted) setDoctors([]); })
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, [token]);

  return { doctors, loading };
}

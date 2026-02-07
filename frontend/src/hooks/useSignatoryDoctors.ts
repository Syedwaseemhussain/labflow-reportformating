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
  const { user } = useAuth();
  const [doctors, setDoctors] = useState<SignatoryDoctor[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    
    let mounted = true;
    setLoading(true);
    apiClient
      .get("/labstaff-doctors", {
      })
      .then(res => { if (mounted) setDoctors(res.data || []); })
      .catch(() => { if (mounted) setDoctors([]); })
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  return { doctors, loading };
}

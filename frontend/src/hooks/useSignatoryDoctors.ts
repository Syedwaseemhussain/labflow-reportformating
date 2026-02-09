// hooks/useSignatoryDoctors.ts
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export interface SignatoryDoctor {
  _id?: string;
  name: string;
  qualification?: string[];
  pmdcNumber?: string;
  showOnReport?: boolean;
}

export function useSignatoryDoctors() {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState<SignatoryDoctor[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;

    let mounted = true;
    setLoading(true);

    apiClient
      .get("/labstaff-doctors")
      .then(res => {
        if (!mounted) return;

        const raw = Array.isArray(res.data) ? res.data : [];
        const visible = raw.filter(d => d?.showOnReport === true);

        setDoctors(visible);
      })
      .catch(() => mounted && setDoctors([]))
      .finally(() => mounted && setLoading(false));

    return () => { mounted = false; };
  }, [user]);

  return { doctors, loading };
}

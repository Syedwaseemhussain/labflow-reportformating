import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";


export function useDoctorShares(startDate?: string, endDate?: string) {
  const { token } = useAuth();
  const [doctorShares, setDoctorShares] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchShares = async () => {
      try {
        const res = await apiClient.get(`/doctors/referrals/summary`, {
          params: {
            startDate,
            endDate,
          },
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        setDoctorShares(res.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchShares();
  }, [startDate, endDate]);

  return { doctorShares, loading };
}

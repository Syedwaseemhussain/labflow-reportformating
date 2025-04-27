import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";

export function useDoctorShares() {
  const [doctorShares, setDoctorShares] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDoctorShares = async () => {
      try {
        const res = await apiClient.get('/doctors/referrals'); // ✅ API call
        setDoctorShares(res.data);
      } catch (error) {
        console.error('❌ Failed to fetch doctor shares', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDoctorShares();
  }, []);

  return { doctorShares, loading };
}

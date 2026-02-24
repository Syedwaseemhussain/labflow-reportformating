import { useEffect, useState } from "react";
import { fetchDoctors, addDoctor, deleteDoctor } from "@/service/doctorService";
import { DoctorReferral } from "@/types/doctor";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext"; // ✅

export const useDoctorReferrals = () => {
  const { user } = useAuth(); // ✅ Access user from context
  const [referrals, setReferrals] = useState<DoctorReferral[]>([]);
  const [loading, setLoading] = useState(false);

  const loadReferrals = async () => {
    setLoading(true);
    try {
      const data = await fetchDoctors();
      setReferrals(data);
    } finally {
      setLoading(false);
    }
  };

  const createReferral = async (newDoctor: DoctorReferral) => {
    // ✅ Format the mobile number: 0334-5071087 → +923345071087
    const formattedMobileNumber = newDoctor.mobile_number
      .replace(/-/g, '')
      .replace(/^0/, '+92');

    const payload = {
      doctorName: newDoctor.doctorName,
      specialization: newDoctor.specialization,
      hospital: newDoctor.hospital,
      commission: Number(newDoctor.commission),
      mobile_number: formattedMobileNumber,
    };

    const created = await addDoctor(payload);
    setReferrals((prev) => [...prev, created]);
  };

  const removeReferral = async (id: string) => {
    await deleteDoctor(id);
    setReferrals((prev) => prev.filter((doc) => doc._id !== id));
  };

  const updateReferral = async (updatedDoctor: DoctorReferral) => {
    const { _id, ...rest } = updatedDoctor;

    // Format phone number if present
    if (rest.mobile_number) {
      rest.mobile_number = rest.mobile_number
        .replace(/-/g, '')
        .replace(/^0/, '+92');
    }

    const response = await apiClient.patch(`doctors/${_id}`, rest);
    const updated = response.data;

    setReferrals((prev) =>
      prev.map((doc) => (doc._id === updated._id ? updated : doc))
    );
  };

  useEffect(() => {
    loadReferrals();
  }, []);

  return { referrals, loading, createReferral, removeReferral, updateReferral };
};

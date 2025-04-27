import {apiClient} from "@/lib/api";
import { DoctorReferral } from "@/types/doctor";

export const fetchDoctors = async (): Promise<DoctorReferral[]> => {
  const response = await apiClient.get("doctors");
  return response.data;
};

export const addDoctor = async (doctor: DoctorReferral): Promise<DoctorReferral> => {
  const response = await apiClient.post("doctors", doctor);
  return response.data;
};

export const deleteDoctor = async (id: string): Promise<void> => {
  await apiClient.delete(`doctors/${id}`);
};

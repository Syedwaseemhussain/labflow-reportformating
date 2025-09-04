// src/lib/api/labStaffDoctors.ts
import { apiClient } from "@/lib/api";

// List all doctors (current lab from JWT)
export const fetchLabStaffDoctors = async () =>
  apiClient.get(`/labstaff-doctors`).then(res => res.data);

// Add doctor
export const addLabStaffDoctor = async (doctor: any) =>
  apiClient.post(`/labstaff-doctors`, doctor).then(res => res.data);

// Update doctor
export const updateLabStaffDoctor = async (id: string, doctor: any) =>
  apiClient.patch(`/labstaff-doctors/${id}`, doctor).then(res => res.data);

// Delete doctor
export const deleteLabStaffDoctor = async (id: string) =>
  apiClient.delete(`/labstaff-doctors/${id}`).then(res => res.data);

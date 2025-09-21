// labsAdminApi.ts - Simplified
import { apiClient } from '@/lib/api';

// Super admin: Get all labs
export async function getAllLabs(params: { search?: string; status?: string }) {
  const res = await apiClient.get('/lab/admin/all', { params });
  return res.data;
}

// Super admin: Get lab stats
export async function getLabStats() {
  const res = await apiClient.get('/lab/admin/stats');
  return res.data;
}

// Super admin: Update lab 
export async function updateLab(labId: string, updates: any) {
  const res = await apiClient.patch(`/lab/admin/${labId}`, updates);
  return res.data;
}

// Super admin: Delete lab
export async function deleteLab(labId: string) {
  const res = await apiClient.delete(`/lab/admin/${labId}`);
  return res.data;
}
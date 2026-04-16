import { apiClient } from '@/lib/api';

export interface LabUsageData {
  labId: string;
  totalDocuments: number;
  storageMB: number;
  calculatedAt: string;
}

export async function getAllLabsUsage(params?: {
  limit?: number;
  skip?: number;
  sortBy?: string;
  sortOrder?: string;
}) {
  const res = await apiClient.get('/admin/usage/labs', { params });
  return res.data;
}

export async function getLabUsage(labId: string): Promise<LabUsageData> {
  const res = await apiClient.get(`/admin/usage/labs/${labId}`);
  return res.data;
}

export async function triggerUsageUpdate() {
  const res = await apiClient.post('/admin/usage/update/all');
  return res.data;
}

export async function triggerLabUsageUpdate(labId: string) {
  const res = await apiClient.post(`/admin/usage/update/${labId}`);
  return res.data;
}

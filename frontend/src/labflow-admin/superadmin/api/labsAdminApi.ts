// labsAdminApi.ts - Simplified
import { apiClient } from '@/lib/api';


//Super admin create labs

export interface CreateLabPayload {
  name: string;
  email: string;
  password: string;
  mobile?: string;
  labName: string;
  departments?: string[];
  plan: string;
  billingCycle: string;
  status: string;
}

export async function createLab(data: CreateLabPayload) {
  const response = await apiClient.post("/labs-data/lab/create", data);
  return response.data;
}


// Super admin: Get all labs (paginated)
export async function getAllLabs(params: {
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: string;
  page?: number;
  limit?: number;
}) {
  const res = await apiClient.get('/labs-data/admin/all', { params });
  return res.data;
}

// Super admin: Get lab stats
export async function getLabStats() {
  const res = await apiClient.get('/labs-data/admin/stats');
  return res.data;
}

// Super admin: Update lab 
export async function updateLab(labId: string, updates: any) {
  const res = await apiClient.patch(`/labs-data/admin/${labId}`, updates);
  return res.data;
}

// Super admin: Get lab stats by date range
export async function getLabStatsByDateRange(
  labId: string,
  startDate: string,
  endDate: string,
  timezone?: string,
) {
  const params: any = { startDate, endDate };
  if (timezone) params.timezone = timezone;
  const res = await apiClient.get(`/labs-data/admin/${labId}/stats`, { params });
  return res.data;
}

// Super admin: Get lab activity/usage data
export async function getLabActivity(labId: string) {
  const res = await apiClient.get(`/labs-data/admin/${labId}/activity`);
  return res.data;
}

// Super admin: Update lab status with reason
export async function updateLabStatus(labId: string, status: string, reason: string) {
  const res = await apiClient.patch(`/labs-data/admin/${labId}/status`, { status, reason });
  return res.data;
}

// Super admin: Delete lab
export async function deleteLab(labId: string) {
  const res = await apiClient.delete(`/labs-data/admin/${labId}`);
  return res.data;
}

// Get Lab Users
export async function getLabWithUsers(labId: string) {
  console.log("API HIT");
  const res = await apiClient.get(`/billing/labflow/lab/${labId}`);
 // console.log(res.data);
  return res.data;
}

// Generate Invoices
export async function generateInvoice(billingId: string) {
  const res = await apiClient.post(`/billing/${billingId}/generate-invoice`);
  return res.data;
}

export const getLabBilling = async (labId: string) => {
  const response = await apiClient.get(`/billing/labflow/lab/${labId}`);
  return response.data;
};
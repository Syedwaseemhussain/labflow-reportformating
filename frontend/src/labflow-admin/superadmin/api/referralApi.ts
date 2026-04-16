import { apiClient } from '@/lib/api';

// ─── Partners ───────────────────────────────────────────

export async function getPartners(params?: { search?: string; status?: string }) {
  const res = await apiClient.get('/admin/referrals/partners', { params });
  return res.data;
}

export async function createPartner(data: {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  commissionRate: number;
  notes?: string;
}) {
  const res = await apiClient.post('/admin/referrals/partners', data);
  return res.data;
}

export async function updatePartner(id: string, data: any) {
  const res = await apiClient.patch(`/admin/referrals/partners/${id}`, data);
  return res.data;
}

// ─── Lab Assignments ────────────────────────────────────

export async function assignLabToPartner(partnerId: string, data: {
  labId: string;
  commissionRate: number;
  startDate: string;
  endDate?: string;
}) {
  const res = await apiClient.post(`/admin/referrals/partners/${partnerId}/assign`, data);
  return res.data;
}

export async function getPartnerLabs(partnerId: string) {
  const res = await apiClient.get(`/admin/referrals/partners/${partnerId}/labs`);
  return res.data;
}

// ─── Commissions ────────────────────────────────────────

export async function getPartnerCommissions(partnerId: string, status?: string) {
  const res = await apiClient.get(`/admin/referrals/partners/${partnerId}/commissions`, {
    params: status ? { status } : {},
  });
  return res.data;
}

export async function triggerCommissionCalculation(period?: string) {
  const res = await apiClient.post('/admin/referrals/commissions/calculate', { period });
  return res.data;
}

export async function markCommissionPaid(commissionId: string) {
  const res = await apiClient.patch(`/admin/referrals/commissions/${commissionId}/pay`);
  return res.data;
}

// ─── Stats ──────────────────────────────────────────────

export async function getReferralStats() {
  const res = await apiClient.get('/admin/referrals/stats');
  return res.data;
}

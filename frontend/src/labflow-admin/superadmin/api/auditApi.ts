import { apiClient } from '@/lib/api';

export interface AuditLogParams {
  page?: number;
  limit?: number;
  labId?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
}

export interface AuditLogEntry {
  _id: string;
  action: string;
  targetType: string;
  targetId: string;
  targetName: string;
  performedBy: string;
  performedByName: string;
  details: Record<string, any>;
  reason: string;
  createdAt: string;
}

export interface AuditLogResponse {
  data: AuditLogEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export async function getAuditLogs(params: AuditLogParams): Promise<AuditLogResponse> {
  const res = await apiClient.get('/admin/audit/logs', { params });
  return res.data;
}

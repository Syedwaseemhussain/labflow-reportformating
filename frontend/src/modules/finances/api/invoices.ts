import { apiClient } from "@/lib/api"; // 👈 or adjust path if needed



export const getTotalRevenue = async (startDate?: string, endDate?: string) => {
  const params: any = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const res = await apiClient.get('/invoices/total-revenue', { params });
  return res.data;
};

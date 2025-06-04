import {apiClient} from "@/lib/api"; // Axios instance
//import { apiClient } from "./apiClient"; // ✅

export const createExpense = async (data: {
  title: string;
  amount: number;
  category: string;
  paymentMethod: string;
  notes?: string;
  date: string;
  labId: string; // 👈 if required
}) => {
  const response = await apiClient.post("/expenses", data);
  return response.data;
};


export const fetchExpenses = async () => {
  const res = await apiClient.get(`/expenses/by-lab`);
  console.log("📦 Expenses API response:", res.data);
  return res.data.data || res.data; // ✅ safe fallback
};

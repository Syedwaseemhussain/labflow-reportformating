// src/api/labflowInventoryApi.ts

import { apiClient } from "@/lib/api"; // Your axios instance

export async function fetchlabflowInventoryItems(search = "", page = 1,
    limit = 50, extra?: Record<string, any>) {
  const res = await apiClient.get("/labflow-admin/inventory-items", {
    params: { search, page, limit, ...(extra || {}) }
  });
  return res.data;
}

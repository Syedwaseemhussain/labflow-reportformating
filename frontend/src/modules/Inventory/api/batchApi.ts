// src/modules/inventory/api/batchApi.ts

import { apiClient } from "@/lib/api";

// Get all batches
export async function fetchBatches() {
  const res = await apiClient.get("/batches");
  return res.data;
}

// Add a batch
export async function addBatch(data: any) {
  const res = await apiClient.post("/batches", data);
  return res.data;
}

// Update a batch
export async function updateBatch(batchId: string, data: any) {
  const res = await apiClient.patch(`/batches/${batchId}`, data);
  return res.data;
}

// Delete a batch
export async function deleteBatch(batchId: string) {
  const res = await apiClient.delete(`/batches/${batchId}`);
  return res.data;
}

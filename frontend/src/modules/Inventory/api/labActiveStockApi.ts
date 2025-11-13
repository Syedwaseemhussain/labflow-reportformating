import { apiClient } from "@/lib/api";

/** TypeScript type */
export interface LabActiveStock {
  id: string;
  itemId: string;
  batchId: string;
  batchNumber?: string;
  quantity: number;
  unit: string;
  size: number;
  volumeIssued: number;
  issuedTo?: string;
  issuedBy?: string;
  receivedDate?: string;
  expiryDate?: string;
  status?: 'pending' | 'approved' | 'rejected';
}

/** Helper: Normalize _id and itemId for consistent FE usage */
function normalizeLabActiveStock(item: any): LabActiveStock {
  return {
    ...item,
    id: item.id || item._id || undefined,
    itemId: typeof item.itemId === "string"
      ? item.itemId
      : item.itemId?.$oid || undefined,
    batchId: typeof item.batchId === "string"
      ? item.batchId
      : item.batchId?.$oid || undefined,
    status: item.status || "pending",
  };
}

/** Fetch lab active stock (paginated) */
export async function fetchLabActiveStock(page = 1, pageSize = 10) {
  try {
    const res = await apiClient.get("/lab-active-stock/issued", {
      params: { page, limit: pageSize }
    });

    return {
      data: Array.isArray(res.data.data)
        ? res.data.data.map(normalizeLabActiveStock)
        : [],
      total: res.data.total ?? 0,
      counts: res.data.counts ?? {
        pending: 0,
        approved: 0,
        issues: 0,
        all: 0
      },
    };
  } catch (error) {
    console.error("Failed to fetch lab active stock:", error);

    // 🟢 FIX: Always return counts on fallback
    return {
      data: [],
      total: 0,
      counts: {
        pending: 0,
        approved: 0,
        issues: 0,
        all: 0
      }
    };
  }
}


/** Add lab active stock */
export async function addLabActiveStock(data: Partial<LabActiveStock>) {
  try {
    const res = await apiClient.post<LabActiveStock>("/lab-active-stock", data);
    return normalizeLabActiveStock(res.data);
  } catch (error) {
    console.error("Failed to add lab active stock:", error);
    throw error;
  }
}

export async function fetchBatchesForItem(itemId: string, cursor?: string, limit: number = 20, status?: string) {
  const res = await apiClient.get<{ data: Batch[]; nextCursor?: string; hasMore?: boolean }>(
    `/lab-active-stock/batches`,
    { params: { itemId, cursor, limit, status } }
  );
  return res.data;
}

export async function fetchAvailableBatches() {
  const res = await apiClient.get("/lab-active-stock/available");
  // res.data ek array hogi, usually InventoryItem[]
  return res.data;
}

// Approve stock issue
export async function approveStockIssue(id: string) {
  const res = await apiClient.patch(`/stock-issue/${id}/approve`);
  return res.data;
}

// Reject stock issue
export async function rejectStockIssue(id: string, data: { issueType: string, quantity: number, remarks: string }) {
  const res = await apiClient.patch(`/stock-issue/${id}/reject`, data);
  return res.data;
}

// Add quick consumption
export async function handleQuickConsume({ batchId, itemId, issuanceId, quantity, unit, reason }) {
  try {
    await apiClient.post("/sample-collections/quick-consume", {
      batchId,
      itemId,
      issuanceId,
      quantity,
      unit,
      reason,
      phase: "quick-consume",
    });

  } catch (err) {
    console.error(err.response?.data?.message || "Failed to consume stock.");
    throw (err);
  }
}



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
    const res = await apiClient.get<{
      data: LabActiveStock[];
      total: number;
    }>("/lab-active-stock/issued", { params: { page, limit: pageSize  } });
    console.log("LabActiveStock API response:", res.data);

    return {
      data: Array.isArray(res.data.data) ? res.data.data.map(normalizeLabActiveStock) : [],
      total: res.data.total ?? 0,
    };
  } catch (error) {
    console.error("Failed to fetch lab active stock:", error);
    return { data: [], total: 0 };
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

/** Approve/reject lab active stock (if you have approve API) */
/*export async function updateLabActiveStockStatus(id: string, status: "approved" | "rejected") {
  try {
    const res = await apiClient.patch<LabActiveStock>(`/lab-active-stock/${id}/status`, { status });
    return normalizeLabActiveStock(res.data);
  } catch (error) {
    console.error("Failed to update lab active stock status:", error);
    throw error;
  }

}*/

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




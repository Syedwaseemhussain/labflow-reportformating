// src/api/stock.ts
import { apiClient } from "@/lib/api";

interface StockBatch {
  _id: string | { $oid: string };
  itemId: string | { $oid: string };
  [key: string]: any;
}

interface PaginatedBatches {
  batches: StockBatch[];
  nextCursor?: string;
  hasMore: boolean;
}

/** Add new inventory stock/batch */
export async function addInventoryStock(data: {
  itemId: string;
  batchNumber: string;
  quantity: number;
  expiryDate?: Date | string;
  receivedDate?: Date | string;
  [key: string]: any;
}): Promise<StockBatch> {
  try {
    // Normalize dates to ISO strings
    const payload = {
      ...data,
      expiryDate: data.expiryDate?.toISOString?.() ?? data.expiryDate,
      receivedDate: data.receivedDate?.toISOString?.() ?? data.receivedDate,
    };
    
    const res = await apiClient.post<StockBatch>("/stock", payload);
    return normalizeBatch(res.data);
  } catch (error) {
    console.error("Failed to add inventory stock:", error);
    throw error;
  }
}

/** Fetch all inventory stocks/batches */
export async function fetchInventoryStocks(): Promise<StockBatch[]> {
  try {
    const res = await apiClient.get<StockBatch[]>("/stock");
    return res.data.map(normalizeBatch);
  } catch (error) {
    console.error("Failed to fetch inventory stocks:", error);
    throw error;
  }
}

/** Fetch paginated batches for one item (cursor-based) */
export async function fetchBatchesByItem(
  itemId: string,
  cursor?: string,
  size?: string,
  limit = 50
): Promise<PaginatedBatches> {
  try {
    const params: Record<string, any> = { limit };
    if (cursor) params.cursor = cursor;
    if (size) params.size = size;
    
    const res = await apiClient.get<PaginatedBatches>(
      `/stock/items/${itemId}/batches`,
      { params }
    );
    
    return {
      ...res.data,
      batches: res.data.batches?.map(normalizeBatch) ?? [],
    };
  } catch (error) {
    console.error("Failed to fetch batches by item:", error);
    throw error;
  }
}

/** Update a stock batch */
export async function updateInventoryStock(
  id: string,
  data: Partial<StockBatch>
): Promise<StockBatch> {
  try {
    const res = await apiClient.patch<StockBatch>(`/stock/${id}`, data);
    return normalizeBatch(res.data);
  } catch (error) {
    console.error("Failed to update inventory stock:", error);
    throw error;
  }
}

/** Delete (soft) a stock batch */
export async function deleteInventoryStock(id: string): Promise<void> {
  try {
    await apiClient.delete(`/stock/${id}`);
  } catch (error) {
    console.error("Failed to delete inventory stock:", error);
    throw error;
  }
}

/** Fetch grouped inventory stock by item for current lab (paginated) */
export async function fetchGroupedInventoryStock(page = 1,pageSize = 10, search = ""): Promise<any> {
  try {
    const res = await apiClient.get("/stock/grouped/items", {
      params: { page, pageSize , search},
    });
    return res.data;
  } catch (error) {
    console.error("Failed to fetch grouped inventory:", error);
    throw error;
  }
}

/** Fetch grouped inventory stock by item for active lab (paginated) */
export async function fetchLabActiveStock(page = 1, pageSize = 10) {
  // Dummy static data, replace with backend API call later
  return {
    data: [],
    total: 0,
  };
}
/** Fetch items that need reorder (low/critical stock) */
export async function fetchReorderSuggestions(): Promise<StockBatch[]> {
  try {
    const res = await apiClient.get("/stock/reorder-suggestions");
    return res.data || [];
  } catch (error) {
    console.error("Failed to fetch reorder suggestions:", error);
    throw error;
  }
}



// Helper function to normalize batch data
function normalizeBatch(batch: StockBatch): StockBatch {
  return {
    ...batch,
    id: typeof batch._id === "string" ? batch._id : batch._id?.$oid,
    itemId: typeof batch.itemId === "string" ? batch.itemId : batch.itemId?.$oid,
  };
}
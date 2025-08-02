import { apiClient } from "@/lib/api";

export interface StockConsumptionInput {
  stockItemId: string;
  quantity: number;
  batchNo: string;
  unit?: string;
}

export interface CreateSampleCollectionPayload {
  patient: string;
  collectionDate: string;
  collectionTime: string;
  sampleType: string;
  sampleNumber: string;
  collectedBy: string;
  notes?: string;
  stockConsumptions?: StockConsumptionInput[];
}

// Accept params for pagination & search
export async function fetchPendingSamplePatientsPaginated({
  page = 1,
  limit = 20,
  search,
  fromDate,
  toDate,
}: { page?: number; limit?: number; search?: string; fromDate?: string; toDate?: string; }) {
  try {
    const response = await apiClient.get('/sample-collections/pending', {
      params: {
        page,
        limit,
        ...(search ? { search } : {}),
        ...(fromDate ? { fromDate } : {}),
        ...(toDate ? { toDate } : {}),
      }
    });
    // Returns { data, totalPages, totalPatients }
    console.log("Fetching with params:", { page, limit, search, fromDate, toDate });

    return response.data;
  } catch (error: any) {
    console.error('Failed to fetch pending sample patients:', error);
    throw new Error(error?.response?.data?.message || 'Failed to load patients');
  }
}



export async function submitSampleCollection(data: CreateSampleCollectionPayload) {
  try {
    const response = await apiClient.post('/sample-collections', data);
    return response.data;
  } catch (error: any) {
    console.error('Failed to submit sample collection:', error);
    throw new Error(error?.response?.data?.message || 'Failed to submit collection');
  }
}


export async function fetchSampleInventoryForTests({ labId, testIds }: { labId: string; testIds: string[] }) {
  try {
    const response = await apiClient.get('/sample-collections/available-items', {
      params: { testIds: testIds.join(',') }
    });
    return response.data; // Array of inventory items with stock/batch info
  } catch (error: any) {
    console.error('Failed to fetch sample inventory items:', error);
    throw new Error(error?.response?.data?.message || 'Failed to load inventory items');
  }
}

// Fetch Inventory Items
export async function fetchSampleAndPPEStock(token) {

  const res = await apiClient.get('/lab-active-stock/sample-ppe-active-stock', {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.data;
}

export async function fetchSampleCollections(labId: string) {
  const res = await apiClient.get(`/sample-collections?labId=${labId}`);
  return res.data;
}

export async function createSampleCollection(
  data: CreateSampleCollectionPayload,
  token: string
) {
  const res = await apiClient.post("/sample-collections", data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
}


export async function addStockConsumption(
  sampleCollectionId: string,
  stockConsumption: StockConsumptionInput
) {
  const res = await apiClient.post(`/sample-collections/${sampleCollectionId}/stock-consumptions`, stockConsumption);
  return res.data;
}

export async function fetchGroupedAvailableStock() {
  const response = await apiClient.get("/lab-active-stock/available"); // Adjust base path if needed
  return response.data;
}
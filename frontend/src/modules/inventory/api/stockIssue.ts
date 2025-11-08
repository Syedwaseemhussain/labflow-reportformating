// src/api/stockIssue.ts
import { apiClient } from "@/lib/api";

export interface StockCorrectionData {
  quantity: number;
  remarks?: string;
  type?: 'correction' | 'return' | 'adjustment';
  unit?: string;
}

export interface LabUser {
  _id: string;
  name: string;
  email?: string;
  role: {
    _id: string;
    name: string;
  };
  department?: string;
}

export interface CorrectedStockIssue {
  _id: string;
  quantity: number;
  corrections: Array<{
    name: string;
    date: string;           // Date string
    quantity: number;
    unit: string;
    oldQuantity?: number;   // Optional (if you save in backend)
    newQuantity?: number;   // Optional
    delta?: number;         // Optional
    remarks?: string;
    type: string;
    correctedBy: string;    // User ID string
  }>;
  // ... other fields as needed
}


/** Issue new stock (POST) */
export async function issueStock(data) {
  // Send dates as ISO strings
  const payload = {
    ...data,
    issueDate: data.issueDate?.toISOString?.() ?? data.issueDate,
  };
  const res = await apiClient.post("/stock-issue", payload);
  return res.data;
}

/** Fetch all issued stock records (GET) */
export async function fetchIssuedStocks(page = 1, pageSize = 10, search = "") {
  const res = await apiClient.get("/stock-issue", {
    params: {
      page,
      pageSize,
      ...(search && { search }),
    }
  });
  return res.data;
}


//----------------Adds a correction to an issued stock item------------ //

export async function addIssuedStockCorrection(
  stockIssueId: string,
  correctionData: StockCorrectionData
): Promise<CorrectedStockIssue> {
  if (!stockIssueId || typeof stockIssueId !== "string" || stockIssueId.length < 8) {
    throw new Error("Invalid stock issue ID");
  }
  if (!correctionData?.quantity || correctionData.quantity <= 0) {
    throw new Error("Quantity must be greater than zero");
  }

  // Axios will add JWT automatically if you set up interceptor!
  const res = await apiClient.post(
    `/stock-issue/${stockIssueId}/corrections`,
    correctionData
  );
  return res.data;
}

/** Fetch batch consumption trace (GET) */
export async function fetchIssuedConsumptionTrace(issuanceId: string) {
  if (!issuanceId || typeof issuanceId !== "string" || issuanceId.length < 8) {
    throw new Error("Invalid issuance ID");
  }
  const res = await apiClient.get(`/stock-issue/issuance/${issuanceId}/consumption-trace`);
  return res.data;
}

export async function fetchAvailableForBatch({ issuanceId }) {
  const params = new URLSearchParams();
  if (issuanceId) params.append('issuanceId', issuanceId);
  const res = await apiClient.get(`/lab-active-stock/available/batch?${params.toString()}`);
  return res.data;
}

/*--------------- fetch Lab Users-----------*/
export const fetchLabUsers = async (token?: string): Promise<LabUser[]> => {
  try {
    const res = await apiClient.get<{ users: LabUser[] }>( // ✅ Response format update
      "/users/current-lab-users",  // ✅ Correct endpoint
      token ? { headers: { Authorization: `Bearer ${token}` } } : {}
    );
    return res.data.users; // ✅ res.data.users access karein
  } catch (err) {
    console.error("Error fetching lab users:", err);
    return [];
  }
};


// src/modules/patients/api/dailytestApi.ts
import { apiClient } from "@/lib/api";

// --- Unified Interfaces ---
export interface TestItem {
    id: string;
    name: string;
    status: "pending" | "in-progress" | "completed" | "cancelled" | "partially-cancelled" | "approved";
    category: string;
    price: number;
    createdAt: string;
    paymentStatus?: string;
    assignedBy?: {  // ✅ New field
        _id: string;
        name: string;
    };
    cancelledBy?: {
        _id: string;
        name: string;
    };
}

export interface DailyTest {
    _id: string; // patient ID
    referenceId: string;
    patientName: string;
    patientId: string;
    testCount: number;
    paymentStatus: "paid" | "unpaid" | "partial";
    overallStatus: "pending" | "in-progress" | "completed" | "approved" | "cancelled";
    totalAmount: number;
    tests: TestItem[];
    patientInfo?: any;
    assignedBy?: {  // ✅ Patient level pe bhi creator
        _id: string;
        name: string;
    };
    cancelledBy?: {
        _id: string;
        name: string;
    };
}

export interface DailyTestsResponse {
    data: DailyTest[];
    total: number;
    page: number;
    pageSize: number;
}

// ✅ Fetch daily tests
export async function fetchDailyTests(
    date: string,
    page = 1,
    pageSize = 10
): Promise<DailyTestsResponse> {
    const res = await apiClient.get(`/patient-test/by-lab`, {
        params: { startDate: date, endDate: date, page, limit: pageSize },
    });
    return res.data as DailyTestsResponse;
}

// ✅ Cancel specific test
export async function cancelSingleTest(testId: string, reason: string): Promise<void> {
    await apiClient.patch(`/patient-test/${testId}/cancel`, { reason });
}

// ✅ Cancel ALL tests for a patient (TEMPORARY)
export async function cancelPatientTests(patientId: string, reason: string): Promise<void> {
    // ✅ Single API call - use backend bulk cancellation
    await apiClient.patch(`/patient-test/by-patient/${patientId}/cancel`, { reason });
}

// ✅ Fetch tests by patient (for temporary cancellation)
export async function getTestsByPatient(patientId: string): Promise<TestItem[]> {
    const res = await apiClient.get(`/patient-test/by-patient/${patientId}`);
    return res.data;
}
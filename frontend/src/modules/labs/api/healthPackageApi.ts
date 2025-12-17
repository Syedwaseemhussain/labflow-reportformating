import { apiClient } from "@/lib/api";

/**
 * ------------------- Create Health Package -------------------
 */
export async function createHealthPackage(payload: any) {
    const response = await apiClient.post("/lab-tests/health-packages", payload);
    return response.data;
}


/**
 * ------------------- Get Health Packages List -------------------
 */
export async function fetchHealthPackages() {
    const response = await apiClient.get("/lab-tests/health-packages");
    return response.data;
}


/**
 * ------------------- Get Single Health Package -------------------
 */
export async function fetchHealthPackageById(id: string) {
    const response = await apiClient.get(`/lab-tests/health-packages/${id}`);
    return response.data;
}

/**
 * ------------------- Update Health Package -------------------
 */
export async function updateHealthPackage(id: string, payload: any) {
    const response = await apiClient.patch(
        `/lab-tests/health-packages/${id}`,
        payload
    );
    return response.data;
}


/**
 * ------------------- Toggle Health Package Status -------------------
 */
export async function toggleHealthPackageStatus(id: string, isActive: boolean) {
    const response = await apiClient.patch(
        `/lab-tests/health-packages/${id}/status`,
        { isActive }
    );
    return response.data;
}

/**
 * ------------------- Delete / Archive Health Package -------------------
 */
export async function deleteHealthPackage(id: string) {
    const response = await apiClient.delete(
        `/lab-tests/health-packages/${id}`
    );
    return response.data;
}


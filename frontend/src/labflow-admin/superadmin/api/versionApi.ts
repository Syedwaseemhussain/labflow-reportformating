import { apiClient } from "@/lib/api";

export const getCurrentVersion = async () => {
    const { data } = await apiClient.get(
        "/version-tracking/admin/labs"
    );
    return data;
};

export const getVersionStats = async () => {
    const { data } = await apiClient.get(
        "/version-tracking/admin/stats"
    );
    return data;
};

//------- Lab Version Usage by lab staff 

export const getLabVersionUsage = async () => {
    const { data } = await apiClient.get(
        "/version-tracking/lab-version-usage"
    );
    return data;
};

// Get Active Users
export const getActiveNow = async () => {
    const { data } = await apiClient.get("/version-tracking/admin/active-now");
    return data;
};
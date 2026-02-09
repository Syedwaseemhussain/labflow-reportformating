import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export type LabSettings = {
    currency: string;
    dateFormat: string;
    timeFormat: "12hr" | "24hr";
    timeZone: string;
    settingsCompleted: boolean;
    [key: string]: any;
};

export function useLabSettings() {
    const { user, hydrated: authHydrated } = useAuth();
    const labId = user?.labId;

    return useQuery<LabSettings>({
        queryKey: ["lab-settings", labId],
        enabled: authHydrated && !!labId,
        queryFn: async () => {
            const { data } = await apiClient.get("/settings");
            return data;
        },
        staleTime: 15 * 60 * 1000,    // ✅ 15 min fresh (tuneable)
        gcTime: 30 * 60 * 1000,      // ✅ 30 min cache in memory (TanStack v5)
        retry: 1,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
    });
}

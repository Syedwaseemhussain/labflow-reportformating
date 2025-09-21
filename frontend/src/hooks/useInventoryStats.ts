import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export function useInventoryStats(startUTC, endUTC) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const { user, token } = useAuth();

    //console.log("useInventoryStats called", { user, startUTC, endUTC });

    useEffect(() => {
        if (!user || !user.labId) {
           // console.log("user info missing", { user });
            return;
        }
        const fetchInventoryStats = async () => {
            try {
                setLoading(true);
               // console.log("CALLING API: /inventory/stats", { startUTC, endUTC, labId: user.labId });
                const response = await apiClient.get("/inventory/stats", {
                    params: {
                        startDate: startUTC,
                        endDate: endUTC,
                    },
                    headers: {
                        Authorization: `Bearer ${token}`, // ya jo bhi tumhara token variable hai
                    },
                });
               // console.log("INVENTORY API RESPONSE", response.data);
                setData(response.data);
            } catch (error) {
                console.error("Error fetching inventory stats:", error);
            } finally {
                setLoading(false);
            }
        };
       // console.log("Fetching inventory stats...");
        fetchInventoryStats();
    }, [startUTC, endUTC, user]);


    return { data, loading };
}

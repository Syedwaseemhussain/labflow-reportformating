import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useRef } from "react";
import { apiClient } from "@/lib/api";

const APP_VERSION = import.meta.env.VITE_APP_VERSION || '1.0.0';

export const useVersionTracking = () => {
    const { user } = useAuth();
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const lastTrackedRef = useRef<number>(0);

    useEffect(() => {
        // ✅ SUPERADMIN CHECK - Pehle hi return karo
         if (!user || user.sessionType !== 'lab') return;

        // ✅ Single trackVersion function
        const trackVersion = async () => {
            const now = Date.now();
            if (now - lastTrackedRef.current < 60000) return;
            lastTrackedRef.current = now;

            try {
                console.log("📤 Sending version for lab");
                await apiClient.post("/version-tracking/track", {
                    version: APP_VERSION,
                });
            } catch (error) {
                console.error("Version tracking failed", error);
            }
        };

        trackVersion();

        intervalRef.current = setInterval(trackVersion, 90 * 60 * 1000);

        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                trackVersion();
            }
        };

        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [user]);
};
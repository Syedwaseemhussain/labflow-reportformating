import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export interface LabBranding {
  name: string;
  tagline?: string;
  logoUrl?: string;
  address?: string;
  contact?: string;
  footerNote: string;
  poweredBy: string;
}

const BRANDING_CACHE_KEY = "labflow_branding_cache";

export function useLabBranding(): { branding: LabBranding | null; loading: boolean } {
  const { user, token } = useAuth();
  const [branding, setBranding] = useState<LabBranding | null>(() => {
    // Load from localStorage on first render
    const cached = localStorage.getItem(BRANDING_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
       // Only fetch if token and labId are available and non-empty
            if (!user?.labId || !token) return;
    const fetchBranding = async () => {
      setLoading(true);
      try {
        const res = await apiClient.get("/lab/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const lab = res.data;

        const labBranding: LabBranding = {
          name: lab.name || "Your Lab Name",
          tagline: lab.tagline || "",
          logoUrl: lab.logoUrl || "",
          address: lab.address || "",
          contact: lab.contact || "",
          footerNote:
            lab.footerNote?.trim() ||
            "This is a system-generated report and does not require a signature.",
          poweredBy: "Powered by LabFlow by Nurix",
        };
        setBranding(labBranding);
        // Save fresh branding in cache
        localStorage.setItem(BRANDING_CACHE_KEY, JSON.stringify(labBranding));
      } catch (err) {
        // Optionally: show toast or log error
        // Do not clear branding, fallback to cached/old
        console.error("❌ Failed to load lab branding", err);
      } finally {
        setLoading(false);
      }
    };

    fetchBranding();
    // Also, optionally add window 'storage' event listener to sync across tabs!
  }, [user?.labId, token]);

  return { branding, loading };
}

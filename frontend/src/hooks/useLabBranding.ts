// hooks/useLabBranding.ts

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

export function useLabBranding(): { branding: LabBranding | null; loading: boolean } {
  const { user, token } = useAuth();
  const [branding, setBranding] = useState<LabBranding | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchBranding = async () => {
      if (!user?.labId || !token) return;
      setLoading(true);
      try {
        const res = await apiClient.get("/lab/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const lab = res.data;

        setBranding({
          name: lab.name || "Your Lab Name",
          tagline: lab.tagline || "",
          logoUrl: lab.logoUrl || "",
          address: lab.address || "",
          contact: lab.contact || "",
          footerNote:
            lab.footerNote?.trim() ||
            "This is a system-generated report and does not require a signature.",
          poweredBy: "Powered by LabFlow by Nurix",
        });
      } catch (err) {
        console.error("❌ Failed to load lab branding", err);
      } finally {
        setLoading(false);
      }
    };

    fetchBranding();
  }, [user?.labId, token]);

  return { branding, loading };
}

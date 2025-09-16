import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export interface LabBranding {
  name: string;
  tagline?: string;
  logoUrl?: string;
  address?: string;
  city?: string;
  clinicRegNumber?: string;
  showClinicRegOnReport?: boolean;
  legalDisclaimer?: string;
  showLegalDisclaimer?: boolean;
  contact?: string;
  footerNote: string;
  poweredBy: string;
}

const BRANDING_CACHE_KEY = "labflow_branding_cache";

export function useLabBranding(): { branding: LabBranding | null; loading: boolean } {
  const { user, token } = useAuth();
  const [branding, setBranding] = useState<LabBranding | null>(() => {
    const cached = localStorage.getItem(BRANDING_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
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
          city: lab.city || "",
          clinicRegNumber: lab.clinicRegNumber || "",
          showClinicRegOnReport: !!lab.showClinicRegOnReport,   // <-- CHANGE HERE
          legalDisclaimer: lab.legalDisclaimer || "",
          showLegalDisclaimer: !!lab.showLegalDisclaimer,
          contact: lab.contact || "",
          footerNote: lab.footerNote?.trim() ||
            "This is a system-generated report and does not require a signature.",

        };//console.log('branding:', branding)


        setBranding(labBranding);
        localStorage.setItem(BRANDING_CACHE_KEY, JSON.stringify(labBranding));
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

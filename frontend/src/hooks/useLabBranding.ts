import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { BlobOptions } from "buffer";

export interface LabBranding {
  name: string;
  tagline?: string;
  logoUrl?: string;
  email?: string;
  address?: string;
  city?: string;
  clinicRegNumber?: string;
  showClinicRegOnReport?: boolean;
  legalDisclaimer?: string;
  showLegalDisclaimer?: boolean;
  showUnverifiedWatermark?: boolean;
  contact?: string;
  footerNote: string;
  poweredBy: string;
  nameUrdu?: string;
  addressUrdu?: string;
  enableUrduSupport?: boolean;
  showUrduName?: boolean;
  showUrduAddress?: boolean;
  showEnglishName?: boolean;
  showEnglishAddress?: boolean;
  lablogoWatermark?: boolean;
  letterheadFormat?: "labflow" | "welfare" | "IDC" | "traditional";
  themeColor?: string;
  accentColor?: string;
  useWelfareFormat?: boolean;
  ngoName?: string;
  projectText?: string;
  affiliationLogoUrl? : string;
  showAffiliatedLogo? : boolean;
}

const BRANDING_CACHE_KEY = "labflow_branding_cache";

export function useLabBranding(): { branding: LabBranding | null; loading: boolean } {
  const { user } = useAuth();
  const [branding, setBranding] = useState<LabBranding | null>(() => {
    const cached = localStorage.getItem(BRANDING_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user?.labId) return;

    const fetchBranding = async () => {
      setLoading(true);
      try {
        const res = await apiClient.get("/lab/profile");

        const lab = res.data;

        const labBranding: LabBranding = {
          name: lab.name || "Your Lab Name",
          tagline: lab.tagline || "",
          logoUrl: lab.logoUrl || "",
          email: lab.email,
          address: lab.address || "",
          city: lab.city || "",
          clinicRegNumber: lab.clinicRegNumber || "",
          showClinicRegOnReport: !!lab.showClinicRegOnReport,   // <-- CHANGE HERE
          legalDisclaimer: lab.legalDisclaimer || "",
          showLegalDisclaimer: !!lab.showLegalDisclaimer,
          showUnverifiedWatermark: lab.showUnverifiedWatermark,
          lablogoWatermark: lab.lablogoWatermark,
          affiliationLogoUrl: lab.affiliationLogoUrl,
          showAffiliatedLogo: lab.showAffiliatedLogo,
          contact: lab.contact || "",
          footerNote: lab.footerNote?.trim() ||
            "This is a system-generated report and does not require a signature.",
          poweredBy: lab.poweredBy || "LabFlow",
          nameUrdu: lab.nameUrdu || "",
          addressUrdu: lab.addressUrdu || "",
          enableUrduSupport: lab.enableUrduSupport || false,
          showUrduName: lab.showUrduName || false,
          showUrduAddress: lab.showUrduAddress || false,
          showEnglishName: lab.showEnglishName !== false, // default true
          showEnglishAddress: lab.showEnglishAddress !== false, // default true
          letterheadFormat: lab.letterheadFormat || "labflow",
          themeColor: lab.themeColor,
          accentColor: lab.accentColor,
          useWelfareFormat: lab.useWelfareFormat,
          ngoName: lab.ngoName,
          projectText: lab.projectText,


        };
        //console.log('branding:', branding)


        setBranding(labBranding);
        localStorage.setItem(BRANDING_CACHE_KEY, JSON.stringify(labBranding));
      } catch (err) {
        console.error("❌ Failed to load lab branding", err);
      } finally {
        setLoading(false);
      }
    };

    fetchBranding();
  }, [user?.labId]);

  return { branding, loading };
}

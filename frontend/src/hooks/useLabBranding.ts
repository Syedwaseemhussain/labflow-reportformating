import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { normalizeLetterheadConfig } from "@/modules/labbranding/utils/Letterheadconfig";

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
  letterheadConfig?: Record<string, any>;
}

export const BRANDING_CACHE_KEY = "labflow_branding_cache";
const BRANDING_UPDATED_EVENT = "labflow_branding_updated";

function readBrandingCache(): LabBranding | null {
  try {
    const cached = localStorage.getItem(BRANDING_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
}

function mapLabToBranding(lab: Record<string, any>): LabBranding {
  return {
    name: lab.name || "Your Lab Name",
    tagline: lab.tagline || "",
    logoUrl: lab.logoUrl || "",
    email: lab.email,
    address: lab.address || "",
    city: lab.city || "",
    clinicRegNumber: lab.clinicRegNumber || "",
    showClinicRegOnReport: !!lab.showClinicRegOnReport,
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
    showEnglishName: lab.showEnglishName !== false,
    showEnglishAddress: lab.showEnglishAddress !== false,
    letterheadFormat: lab.letterheadFormat || "labflow",
    themeColor: lab.themeColor,
    accentColor: lab.accentColor,
    useWelfareFormat: lab.useWelfareFormat,
    ngoName: lab.ngoName,
    projectText: lab.projectText,
    letterheadConfig: normalizeLetterheadConfig(lab, lab?._id ?? "unknown"),
  };
}

export function syncBrandingCache(lab: Record<string, any>): LabBranding {
  const branding = mapLabToBranding(lab);
  localStorage.setItem(BRANDING_CACHE_KEY, JSON.stringify(branding));
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<LabBranding>(BRANDING_UPDATED_EVENT, { detail: branding })
    );
  }
  return branding;
}

export function useLabBranding(): { branding: LabBranding | null; loading: boolean } {
  const { user } = useAuth();
  const [branding, setBranding] = useState<LabBranding | null>(() => readBrandingCache());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user?.labId) return;

    const fetchBranding = async () => {
      setLoading(true);
      try {
        const res = await apiClient.get("/lab/profile");

        const lab = res.data;
        const labBranding = mapLabToBranding(lab);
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

  useEffect(() => {
    const handleBrandingUpdate = (event: Event) => {
      const next = (event as CustomEvent<LabBranding>).detail;
      if (next) {
        setBranding(next);
        return;
      }
      setBranding(readBrandingCache());
    };

    window.addEventListener(BRANDING_UPDATED_EVENT, handleBrandingUpdate);
    return () => {
      window.removeEventListener(BRANDING_UPDATED_EVENT, handleBrandingUpdate);
    };
  }, []);

  return { branding, loading };
}

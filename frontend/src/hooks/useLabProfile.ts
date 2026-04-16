// hooks/useLabProfile.ts
import { useEffect, useState, useCallback } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { BlobOptions } from "buffer";
import { useQueryClient } from "@tanstack/react-query";


export interface LabProfile {
  _id?: string;
  clinicRegNumber: string;
  name: string;
  tagline?: string;
  logoUrl?: string;
  affiliationLogoUrl?: string;
  address?: string;
  contact?: string;
  footerNote?: string;
  shortCode?: string;
  city?: string;
  zip?: string;
  email?: string;
  phone?: string;
  departments?: string[];
  showClinicRegOnReport?: boolean;
  legalDisclaimer?: string;
  showLegalDisclaimer?: boolean;
  showUnverifiedWatermark?: boolean;
  nameUrdu?: string;
  addressUrdu?: string;
  enableUrduSupport?: boolean;
  showUrduName?: boolean;
  showUrduAddress?: boolean;
  showEnglishName?: boolean;
  showEnglishAddress?: boolean;
  letterheadFormat?: "labflow" | "welfare" | "IDC" | "traditional";
  themeColor?: string;
  accentColor?: string;
  lablogoWatermark?: boolean;
  useWelfareFormat?: boolean;
  ngoName?: string;
  projectText?: string;
  letterheadConfig?: any;
}

export function useLabProfile() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [lab, setLab] = useState<LabProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLab = useCallback(async () => {
    if (!user?.labId) {
      setLoading(false);
      return;
    }
    setLoading(true);

    try {
      const res = await apiClient.get("/lab/profile");

      setLab(res.data);
    } catch {
      toast({ title: "Failed to load lab profile", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [user?.labId]);

  useEffect(() => {
    fetchLab();
  }, [fetchLab]);

  return {
    lab,
    setLab,
    loading,
    refetch: fetchLab,
  };
}

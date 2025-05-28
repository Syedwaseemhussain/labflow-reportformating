// src/hooks/useReportActions.tsx

import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { pdf } from "@react-pdf/renderer";
import { saveAs } from "file-saver";
import { TestResultPDF } from "@/components/test-results/TestResultPDF";
import { useLabBranding } from "@/hooks/useLabBranding";
import { useAuth } from "@/contexts/AuthContext";

export function useReportActions() {
  const { toast } = useToast();
  const { branding } = useLabBranding();
  const { token } = useAuth();

  const fetchFullReportById = async (patientTestId: string) => {
    try {
      const res = await apiClient.get(`/test-results/by-patient-test/${patientTestId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    } catch (err) {
      toast({ title: "Error fetching report", description: "Could not load full test result data.", variant: "destructive" });
      return null;
    }
  };

  const generateAndDownloadPDF = async (result: any, fileName: string) => {
    const blob = await pdf(<TestResultPDF result={result} branding={branding} />).toBlob();
    saveAs(blob, fileName);
  };

  const generateAndOpenPDF = async (result: any) => {
    if (typeof window === "undefined") return; // prevent SSR error
    const blob = await pdf(<TestResultPDF result={result} branding={branding} />).toBlob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  };

  const generateAndSharePDF = async (result: any) => {
    const blob = await pdf(<TestResultPDF result={result} branding={branding} />).toBlob();
    const file = new File([blob], "report.pdf", { type: "application/pdf" });
    if (navigator.share && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ title: "Lab Report", files: [file] });
      } catch (error) {
        toast({ title: "Sharing cancelled or failed", variant: "default" });
      }
    } else {
      toast({ title: "Sharing not supported", description: "Your device or browser does not support PDF sharing.", variant: "destructive" });
    }
  };

  // Main action handler (to be used in both screens)
  const handleReportAction = async (
    action: "download" | "print" | "view" | "share",
    report: any
  ) => {
    const patientTestId = report?.patientTest?._id;
    if (!patientTestId) {
      toast({ title: "Invalid report", description: "Missing patient test info.", variant: "destructive" });
      return;
    }

    if (report.status === "pending") {
      toast({
        title: "Report not ready",
        description: "This report is still pending and not available for this action.",
        variant: "default",
      });
      return;
    }

    const fullReportData = await fetchFullReportById(patientTestId);
    if (!fullReportData) return;

    // Optional: consistent status calculation if needed
    let computedStatus: string = fullReportData.status || "pending";
    const hasTestResult = (fullReportData.parameters || []).length > 0;
    const hasRemarks = !!fullReportData.doctorRemarks;

    if (hasTestResult && hasRemarks) computedStatus = "approved";
    else if (hasTestResult && !hasRemarks) computedStatus = "completed";
    else if (!hasTestResult && hasRemarks) computedStatus = "in-progress";
    else if (!hasTestResult && !hasRemarks && fullReportData.status !== 'pending') {
      computedStatus = "in-progress";
    } else {
      computedStatus = fullReportData.status || "pending";
    }

    const finalReportPayload = { ...fullReportData, status: computedStatus };

    switch (action) {
      case "download":
        await generateAndDownloadPDF(finalReportPayload, `Report-${finalReportPayload.patientTest?.patient?.patientId || report._id}.pdf`);
        break;
      case "print":
      case "view":
        await generateAndOpenPDF(finalReportPayload);
        break;
      case "share":
        await generateAndSharePDF(finalReportPayload);
        break;
    }
  };

  return { handleReportAction };
}

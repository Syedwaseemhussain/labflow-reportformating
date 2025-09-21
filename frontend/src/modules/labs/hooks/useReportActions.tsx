import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { pdf } from "@react-pdf/renderer";
import { saveAs } from "file-saver";
import { TestResultPDF } from "@labs/components/test-results/TestResultPDF";
import { useLabBranding } from "@/hooks/useLabBranding";
import { useAuth } from "@/contexts/AuthContext";
import { usePermission } from "@/hooks/usePermission";
import { useSignatoryDoctors } from "@/hooks/useSignatoryDoctors";

export function useReportActions() {
  const { toast } = useToast();
  const { branding } = useLabBranding();
  const { token } = useAuth();
  const { hasPermission } = usePermission();
  const { doctors } = useSignatoryDoctors();

  const fetchFullReportById = async (patientTestId: string) => {
    try {
      const res = await apiClient.get(
        `/test-results/by-patient-test/${patientTestId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return res.data;
    } catch (err) {
      toast({
        title: "Error fetching report",
        description: "Could not load full test result data.",
        variant: "destructive",
      });
      return null;
    }
  };
  

  const generateAndDownloadPDF = async (result: any, previousResults: any[], fileName: string, printMode?: "plain" | "letterhead") => {
    const blob = await pdf(
      <TestResultPDF
        result={result}
        previousResults={previousResults} // ✅ Changed to array
        branding={branding}
        plainMode={printMode === "plain"}
        doctors={doctors} />
    ).toBlob();
    saveAs(blob, fileName);
  };

  const generateAndOpenPDF = async (result: any, previousResults: any[], printMode?: "plain" | "letterhead") => {
    if (typeof window === "undefined") return;

    const pdfWindow = window.open("", "_blank");
    if (!pdfWindow) {
      toast({
        title: "Popup blocked",
        description: "Please enable popups.",
        variant: "destructive",
      });
      return;
    }

    pdfWindow.document.write(
      "<p style='font-family:sans-serif;text-align:center;margin-top:2rem;'>Generating PDF...<br>Please wait.</p>"
    );

    const blob = await pdf(
      <TestResultPDF 
        result={result} 
        previousResults={previousResults} // ✅ Changed to array
        branding={branding}
        plainMode={printMode === "plain"}
        doctors={doctors} />
    ).toBlob();

    const url = URL.createObjectURL(blob);
    pdfWindow.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const generateAndSharePDF = async (result: any, previousResults: any[], printMode?: "plain" | "letterhead") => {
    const blob = await pdf(
      <TestResultPDF 
        result={result} 
        previousResults={previousResults} // ✅ Changed to array
        branding={branding} 
        plainMode={printMode === "plain"} 
        doctors={doctors} />
    ).toBlob();

    const file = new File([blob], "report.pdf", { type: "application/pdf" });
    if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ title: "Lab Report", files: [file] });
      } catch (error) {
        toast({ title: "Sharing cancelled or failed", variant: "default" });
      }
    } else {
      toast({
        title: "Sharing not supported",
        description: "Your device or browser does not support PDF sharing.",
        variant: "destructive",
      });
    }
  };

  const handleReportAction = async (
    action: "download" | "print" | "view" | "share",
    report: any,
    printMode?: "plain" | "letterhead"
  ) => {
    try {
      if (action === "download") hasPermission("download_report");
      if (action === "share") hasPermission("share_report");
      if (action === "print" || action === "view") hasPermission("generate_report");
    } catch (err: any) {
      toast({
        title: "Permission Denied",
        description: err.message,
        variant: "destructive",
      });
      return;
    }

    const patientTestId = report?.patientTest?._id;
    if (!patientTestId) {
      toast({
        title: "Invalid report",
        description: "Missing patient test info.",
        variant: "destructive",
      });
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
    console.log("FULL REPORT DATA:", fullReportData.sampleCollection);

    if (!fullReportData) return;

    // ✅ Correctly extract previousResults from backend response
    const previousResults = fullReportData.previousResults || [];
    
    //console.log("Previous results from backend:", previousResults);

    let computedStatus: string = fullReportData.status || "pending";
    const hasTestResult = (fullReportData.parameters || []).length > 0;
    const hasRemarks = !!fullReportData.doctorRemarks;

    if (hasTestResult && hasRemarks) computedStatus = "approved";
    else if (hasTestResult && !hasRemarks) computedStatus = "completed";
    else if (!hasTestResult && hasRemarks) computedStatus = "in-progress";
    else if (!hasTestResult && !hasRemarks && fullReportData.status !== "pending") {
      computedStatus = "in-progress";
    } else {
      computedStatus = fullReportData.status || "pending";
    }

    const finalReportPayload = { ...fullReportData, status: computedStatus };

    switch (action) {
      case "download":
        await generateAndDownloadPDF(
          finalReportPayload,
          previousResults, // ✅ Pass array
          `Report-${finalReportPayload?.patientTest?.patient?.patientId || report._id}.pdf`,
          printMode
        );
        break;
      case "print":
      case "view":
        await generateAndOpenPDF(finalReportPayload, previousResults, printMode);
        break;
      case "share":
        await generateAndSharePDF(finalReportPayload, previousResults, printMode);
        break;
    }
  };

  return { handleReportAction };
}
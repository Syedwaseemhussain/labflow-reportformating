// src/hooks/patient/usePatientReportActions.ts
import { useToast } from "@/components/ui/use-toast";
import { patientApiClient } from "@/lib/patientApi";
import { pdf } from "@react-pdf/renderer";
import { saveAs } from "file-saver";
import { TestResultPDF } from "@labs/components/test-results/TestResultPDF";
import { useLabBranding } from "@/hooks/useLabBranding";
import { usePatientAuth } from "@/contexts/PatientAuthContext";

export function usePatientReportActions() {
  const { toast } = useToast();
  const { branding } = useLabBranding();
  const { patient } = usePatientAuth();
  const token = patient?.token;


  // 🟢 Helper: Fetch branding by labId
  const fetchBrandingByLabId = async (labId: string) => {
    if (!labId) return null;
    try {
      const res = await patientApiClient.get(`/lab/${labId}/profile`);
      console.log("Lab Branding API Response:", res.data);
      return res.data;
    } catch (err) {
      return null; // or show toast
    }
  };

  const fetchFullReportById = async (testResultId: string) => {
    if (!testResultId) {
      toast({
        title: "Invalid report",
        description: "Missing test result ID.",
        variant: "destructive",
      });
      return;
    }
    try {
      const res = await patientApiClient.get(`/test-results/self/${testResultId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('📋 Full Report Data:', res.data);
      console.log('📊 Previous Results:', res.data.previousResults);
      console.log('🔢 Previous Results Count:', res.data.previousResults?.length);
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


  const generateAndDownloadPDF = async (result: any, fileName: string, branding: any, printMode?: "plain" | "letterhead") => {
    const blob = await pdf(
      <TestResultPDF
        result={result}
        branding={branding}
        plainMode={printMode === "plain"}
        previousResults={result.previousResults}
      />
    ).toBlob();
    saveAs(blob, fileName);
  };

  const generateAndOpenPDF = async (result: any, branding: any, printMode?: "plain" | "letterhead") => {
    if (typeof window === "undefined") return;
    // console.log("[PatientPortal] TestResultPDF call", { result, branding });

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
        branding={branding}
        plainMode={printMode === "plain"}
        previousResults={result.previousResults}
      />
    ).toBlob();

    const url = URL.createObjectURL(blob);
    pdfWindow.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const generateAndSharePDF = async (result: any, branding: any, printMode?: "plain" | "letterhead") => {
    const blob = await pdf(
      <TestResultPDF
        result={result}
        branding={branding}
        plainMode={printMode === "plain"}
        previousResults={result.previousResults}
      />
    ).toBlob();


    const file = new File([blob], "report.pdf", { type: "application/pdf" });
    if (
      navigator.share &&
      navigator.canShare &&
      navigator.canShare({ files: [file] })
    ) {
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
    const testResultId = report?._id; // Use TestResult._id not PatientTest._id
    if (!testResultId) {
      toast({
        title: "Invalid report",
        description: "Missing test result ID.",
        variant: "destructive",
      });
      return;
    }

    if (report.status === "pending") {
      toast({
        title: "Report not ready",
        description: "This report is still pending.",
        variant: "default",
      });
      return;
    }

    const fullReportData = await fetchFullReportById(testResultId); // Pass TestResult._id
    if (!fullReportData) return;

    // 🟢 GET LAB BRANDING for this report
    const labId =
      report?.labId ||
      fullReportData?.labId ||
      report?.lab ||
      fullReportData?.lab ||
      report?.patientTest?.lab ||
      fullReportData?.patientTest?.lab;

    let branding = null;
    if (labId) {
      branding = await fetchBrandingByLabId(labId);
      console.log("[PatientPortal] LAB BRANDING for PDF:", { labId, branding });

    }

    const computedStatus = fullReportData.status || "pending";
    const finalReportPayload = { ...fullReportData, status: computedStatus };

    switch (action) {
      case "download":
        await generateAndDownloadPDF(
          finalReportPayload,
          `Report-${report._id}.pdf`, branding,
          printMode
        );
        break;
      case "print":
      case "view":
        await generateAndOpenPDF(finalReportPayload, branding, printMode);
        break;
      case "share":
        await generateAndSharePDF(finalReportPayload, branding, printMode);
        break;
    }
  };


  return { handleReportAction };
}
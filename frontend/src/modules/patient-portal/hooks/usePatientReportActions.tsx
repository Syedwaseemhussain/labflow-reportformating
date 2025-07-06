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

  const fetchFullReportById = async (patientTestId: string) => {
    try {
      const res = await patientApiClient.get(`/test-results/self/${patientTestId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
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

  const generateAndDownloadPDF = async (result: any, fileName: string, printMode?: "plain" | "letterhead") => {
    const blob = await pdf(
      <TestResultPDF result={result} branding={branding} plainMode={printMode === "plain"} />
    ).toBlob();
    saveAs(blob, fileName);
  };

  const generateAndOpenPDF = async (result: any, printMode?: "plain" | "letterhead") => {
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
      <TestResultPDF result={result} branding={branding} plainMode={printMode === "plain"} />
    ).toBlob();

    const url = URL.createObjectURL(blob);
    pdfWindow.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const handleReportAction = async (
    action: "download" | "print" | "view",
    report: any,
    printMode?: "plain" | "letterhead"
  ) => {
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
        description: "This report is still pending.",
        variant: "default",
      });
      return;
    }

    const fullReportData = await fetchFullReportById(patientTestId);
    if (!fullReportData) return;

    const computedStatus = fullReportData.status || "pending";
    const finalReportPayload = { ...fullReportData, status: computedStatus };

    switch (action) {
      case "download":
        await generateAndDownloadPDF(
          finalReportPayload,
          `Report-${report._id}.pdf`,
          printMode
        );
        break;
      case "print":
      case "view":
        await generateAndOpenPDF(finalReportPayload, printMode);
        break;
    }
  };

  return { handleReportAction };
}
// src/hooks/patient/usePatientReportActions.ts
import { useToast } from "@/components/ui/use-toast";
import { patientApiClient } from "@/lib/patientApi";
import { pdf } from "@react-pdf/renderer";
import { saveAs } from "file-saver";
import { TestResultPDF } from "@/modules/labs/components/test-results/TestResultPDF";
import { useLabBranding } from "@/hooks/useLabBranding";
import { useLabFormat } from "@/hooks/useLabFormat";
import QRCode from "qrcode";

export function usePatientReportActions() {
  const { toast } = useToast();
  const { branding } = useLabBranding();
  const { formatDate, formatDateTime, sampleCollectionEnabled } = useLabFormat();

  const patientPortalUrl = import.meta.env.VITE_PATIENT_PORTAL_URL as string | undefined;
  const baseUrl =
    (import.meta.env.VITE_FRONTEND_URL as string | undefined) ||
    (patientPortalUrl ? patientPortalUrl.replace(/\/patient-login\/?$/, "") : "http://localhost:8080");
  const fallbackLogin = patientPortalUrl || `${baseUrl}/patient-login`;

  const qrFromUrl = (url: string) => {
    return QRCode.toDataURL(url, { width: 180, margin: 1 });
  };

  const buildReportUrl = (patientId: string, pin: string, reportId: string) => {
    return `${baseUrl}/patient-login?patientId=${patientId}&pin=${pin}&redirectTo=/patient/report/${reportId}`;
  };

  const generatePatientQR = async (report: any) => {
    try {
      const reportId = report?.testResultId || report?._id;
      if (!reportId) return qrFromUrl(fallbackLogin);

      const { data } = await patientApiClient.get("/patient-access/my-access");
      const patientId = data?.patientId;
      const pin = data?.accessPin;

      if (!patientId || !pin) return qrFromUrl(fallbackLogin);
      const url = buildReportUrl(patientId, pin, reportId);
      return qrFromUrl(url);
    } catch {
      return qrFromUrl(fallbackLogin);
    }
  };

  const toSafeFilePart = (value?: string) =>
    (value || "")
      .trim()
      .replace(/\s+/g, "_")
      .replace(/[^a-zA-Z0-9_-]/g, "");


  // 🟢 Helper: Fetch branding by labId
  const fetchBrandingByLabId = async (labId: string) => {
    if (!labId) return null;
    try {
      const res = await patientApiClient.get(`/lab/${labId}/profile`);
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
      const res = await patientApiClient.get(`/patient-reports/self/${testResultId}`);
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


  const generateAndDownloadPDF = async (
    result: any,
    fileName: string,
    branding: any,
    qrImage?: string,
    printMode?: "plain" | "letterhead"
  ) => {
    const blob = await pdf(
      <TestResultPDF
        result={result}
        branding={branding}
        plainMode={printMode === "plain"}
        previousResults={result.previousResults}
        qrImage={qrImage}
        formatters={{ formatDate, formatDateTime, sampleCollectionEnabled }}
      />
    ).toBlob();
    saveAs(blob, fileName);
  };

  const generateAndOpenPDF = async (
    result: any,
    branding: any,
    qrImage?: string,
    printMode?: "plain" | "letterhead"
  ) => {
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
        qrImage={qrImage}
        formatters={{ formatDate, formatDateTime, sampleCollectionEnabled }}
      />
    ).toBlob();

    const url = URL.createObjectURL(blob);
    pdfWindow.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const generateAndSharePDF = async (
    result: any,
    branding: any,
    qrImage?: string,
    printMode?: "plain" | "letterhead"
  ) => {
    const blob = await pdf(
      <TestResultPDF
        result={result}
        branding={branding}
        plainMode={printMode === "plain"}
        previousResults={result.previousResults}
        qrImage={qrImage}
        formatters={{ formatDate, formatDateTime, sampleCollectionEnabled }}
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
    const testResultId =
      report?.testResultId ||
      report?._id ||
      report?.patientTest?._id;
    if (!testResultId) {
      toast({
        title: "Invalid report",
        description: "Missing test result ID.",
        variant: "destructive",
      });
      return;
    }

    if (!["approved", "completed"].includes(report.status)) {
      toast({
        title: "Report not available",
        description: `This report cannot be accessed in "${report.status}" state.`,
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
    const qrImage = await generatePatientQR(finalReportPayload);

    const patientName =
      finalReportPayload?.patientTest?.patient?.fullName ||
      finalReportPayload?.patient?.fullName ||
      "Patient";
    const labShortCode =
      branding?.shortCode ||
      branding?.labShortCode ||
      "LAB";
    const filePrefix = `${toSafeFilePart(labShortCode)}-${toSafeFilePart(patientName)}`;
    const fileName = `${filePrefix}.pdf`;

    switch (action) {
      case "download":
        await generateAndDownloadPDF(
          finalReportPayload,
          fileName,
          branding,
          qrImage,
          printMode
        );
        break;
      case "print":
      case "view":
        await generateAndOpenPDF(finalReportPayload, branding, qrImage, printMode);
        break;
      case "share":
        await generateAndSharePDF(finalReportPayload, branding, qrImage, printMode);
        break;
    }
  };


  return { handleReportAction };
}

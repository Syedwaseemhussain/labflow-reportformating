import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { Page, pdf, Document as PDFDocument } from "@react-pdf/renderer";
import { saveAs } from "file-saver";
import { TestResultPDF, TestResultPDFContent, styles } from "../components/test-results/TestResultPDF";
import { useLabBranding } from "@/hooks/useLabBranding";
import { useAuth } from "@/contexts/AuthContext";
import { usePermission } from "@/hooks/usePermission";
import { useSignatoryDoctors } from "@/hooks/useSignatoryDoctors";
import QRCode from "qrcode";
import { useState } from "react";


export function useReportActions() {

  const { toast } = useToast();
  const { branding } = useLabBranding();
  const { user, token } = useAuth();
  const { hasPermission } = usePermission();
  const { doctors } = useSignatoryDoctors();
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0); // ✅ Progress tracking
  const [currentStage, setCurrentStage] = useState<string>(""); // ✅ Current stage
  const [currentAction, setCurrentAction] = useState<"download" | "print" | "view" | "share" | null>(null);
  const [processingActions, setProcessingActions] = useState<Set<string>>(new Set());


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

  // ----------QR Code Maker-------------------
  const generateReportQR = async (result) => {
    const baseUrl = import.meta.env.VITE_FRONTEND_URL || "http://localhost:8080";
    const patientId = result.patientTest?.patient?.patientId;
    const reportId = result._id;
    const fallbackUrl = `${baseUrl}/patient-login`;

    try {
      if (!patientId || !reportId) {
        return await QRCode.toDataURL(fallbackUrl, { width: 180, margin: 1 });
      }

      const response = await apiClient.get(`/patient-access/by-patient/${patientId}`);

      const { accessPin } = response.data;

      const reportUrl = `${baseUrl}/patient-login?patientId=${patientId}&pin=${accessPin}&redirectTo=/test-results/${reportId}`;

      // ✅ Generate QR image safely
      const qrDataUrl = await QRCode.toDataURL(reportUrl, { width: 180, margin: 1 });
      return qrDataUrl;
    } catch (error) {
      console.error("❌ QR generation failed:", error.response?.data || error.message);
      // ✅ Return a base64 fallback image instead of a plain string
      return await QRCode.toDataURL(fallbackUrl, { width: 180, margin: 1 });
    }
  };

  /*------------------ Bulk QR Code Maker ---------- */

  const generateBulkQRCodes = async (reports: any[]): Promise<Map<string, string>> => {
    // 1. Extract unique patient IDs
    const patientIds = [...new Set(
      reports
        .map(r => r.patientTest?.patient?.patientId)
        .filter(Boolean)
    )];

    if (patientIds.length === 0) {
      console.warn('No patient IDs found for QR generation');
      return new Map();
    }

    // 2. Batch fetch access pins (SINGLE API CALL)
    try {
      const response = await apiClient.post('/patient-access/batch-access-pins', {
        patientIds
      });

      const accessPins = response.data.accessPins;
      const baseUrl = import.meta.env.VITE_FRONTEND_URL || 'http://localhost:8080';


      // 3. Generate QR codes in parallel
      const qrPromises = reports.map(async (report) => {
        const patientId = report.patientTest?.patient?.patientId;
        const accessPin = patientId ? accessPins[patientId] : null;

        if (!patientId || !accessPin) {
          console.warn(`No access pin for patient ${patientId}`);
          return { reportId: report._id, qrCode: null };
        }

        // Build QR URL
        const qrUrl = `${baseUrl}/patient-login?patientId=${patientId}&pin=${accessPin}&redirectTo=/test-results/${report._id}`;

        try {
          const qrCode = await QRCode.toDataURL(qrUrl, { width: 180, margin: 1 });
          return { reportId: report._id, qrCode };
        } catch (error) {
          console.error(`QR generation failed for report ${report._id}`, error);
          return { reportId: report._id, qrCode: null };
        }
      });

      const results = await Promise.all(qrPromises);

      // Convert to Map
      return new Map(results.map(r => [r.reportId, r.qrCode]));

    } catch (error) {
      console.error('Batch QR generation failed:', error);
      return new Map(); // Return empty map on failure
    }
  };

  const getPrintedMeta = () => ({
    printedBy: user?.name || "",
    printedAt: new Date().toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  });


  const generateAndDownloadPDF = async (result: any, previousResults: any[], fileName: string, printMode?: "plain" | "letterhead") => {
    const qrImage = await generateReportQR(result);
    const blob = await pdf(
      <TestResultPDF
        result={result}
        previousResults={previousResults} // ✅ Changed to array
        branding={branding}
        plainMode={printMode === "plain"}
        doctors={doctors}
        qrImage={qrImage}
        printedMeta={getPrintedMeta()}
      />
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

    const qrImage = await generateReportQR(result);

    const blob = await pdf(
      <TestResultPDF
        result={result}
        previousResults={previousResults} // ✅ Changed to array
        branding={branding}
        plainMode={printMode === "plain"}
        doctors={doctors}
        qrImage={qrImage}
        printedMeta={getPrintedMeta()}
      />
    ).toBlob();

    const url = URL.createObjectURL(blob);
    pdfWindow.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const generateAndSharePDF = async (result: any, previousResults: any[], printMode?: "plain" | "letterhead") => {
    const qrImage = await generateReportQR(result);

    const blob = await pdf(
      <TestResultPDF
        result={result}
        previousResults={previousResults} // ✅ Changed to array
        branding={branding}
        plainMode={printMode === "plain"}
        doctors={doctors}
        qrImage={qrImage}
        printedMeta={getPrintedMeta()}
      />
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

  const generateAndPrintPDF = async (
    result: any,
    previousResults: any[],
    printMode?: "plain" | "letterhead"
  ) => {
    try {
      const qrImage = await generateReportQR(result);

      const blob = await pdf(
        <TestResultPDF
          result={result}
          previousResults={previousResults}
          branding={branding}
          plainMode={printMode === "plain"}
          doctors={doctors}
          qrImage={qrImage}
          printedMeta={getPrintedMeta()}
        />
      ).toBlob();

      const url = URL.createObjectURL(blob);

      // ✅ Method 1: Direct print using iframe (Most reliable)
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = url;
      document.body.appendChild(iframe);

      iframe.onload = () => {

        // Multiple attempts for reliability
        setTimeout(() => {
          try {
            iframe.contentWindow?.print();
          } catch (e) {
            console.error("First print attempt failed:", e);
          }
        }, 1000);

        setTimeout(() => {
          try {
            iframe.contentWindow?.print();
          } catch (e) {
            console.error("Second print attempt failed:", e);
          }
        }, 2000);

        // Cleanup after 10 seconds
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
          URL.revokeObjectURL(url);
        }, 10000);
      };

      iframe.onerror = () => {
        console.error("❌ Failed to load PDF in iframe");
        showDownloadFallback(blob, result);
        URL.revokeObjectURL(url);
      };

    } catch (err) {
      console.error("❌ PDF generation failed", err);
      toast({
        title: "Print failed",
        description: "Could not generate the report.",
        variant: "destructive",
      });
    }
  };


  // Fallback function if auto-print fails
  const showDownloadFallback = (blob: Blob, result: any) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lab-report-${result.id || Date.now()}.pdf`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: "Auto-print failed",
      description: "PDF downloaded instead. Please print manually.",
      variant: "default",
    });
  };

  // ✅ SINGLE FUNCTION FOR BOTH ACTIONS
  const handleBulkAction = async (
    reportIds: string[],
    action: "download" | "print" | "share"
  ) => {
    if (!reportIds.length) {
      toast({ title: "No reports selected" });
      return;
    }

    setIsLoading(true);
    setProgress(0);
    setCurrentStage("Starting...");

    let progressToastId: string | number | undefined;

    try {

      // ✅ Show initial toast with progress
      const { id: toastId } = toast({
        title: "📊 Processing Reports",
        description: `Preparing ${reportIds.length} reports...`,
        duration: Infinity, // Never auto-close
      });
      progressToastId = toastId;

      // ✅ 1. Fetch reports
      setCurrentStage("Fetching reports...");
      setProgress(10);

      const response = await apiClient.post('/test-results/bulk-fetch-report', {
        reportIds,
        includePreviousResults: true,
        includePaymentInfo: true
      });

      const reports = response.data; // Backend should return array directly

      setProgress(30);
      setCurrentStage(`${reports.length} reports loaded`);

      // Validation
      if (!Array.isArray(reports) || reports.length === 0) {
        throw new Error("Invalid response format or no reports found");
      }

      // 2. Generate QR codes
      setCurrentStage("Generating QR codes...");
      const qrMap = await generateBulkQRCodes(reports);
      setProgress(50);
      setCurrentStage("QR codes generated");

      // 3. Create PDF
      setCurrentStage("Generating PDF document...");
      const BulkDocument = () => (
        <PDFDocument>
          {reports.map((report, index) => (
            <Page key={index} size="A4" style={styles.page}>
              <TestResultPDFContent
                result={report}
                previousResults={report.previousResults || []}
                branding={branding}
                plainMode={false}
                doctors={doctors}
                qrImage={qrMap.get(report._id)}
                printedMeta={getPrintedMeta()}
              />
            </Page>
          ))}
        </PDFDocument>
      );

      setProgress(70);
      const blob = await pdf(<BulkDocument />).toBlob();
      setProgress(90);
      setCurrentStage("Finalizing...");

      if (action === "download") {

        // ✅ DOWNLOAD
        saveAs(blob, `lab-reports-${reports.length}-${Date.now()}.pdf`);

        toast({
          title: "✅ Bulk Download Complete",
          description: `${reports.length} reports downloaded as single PDF`,
          variant: "default",
        });
      } else if (action === "share") {
        // ✅ NEW: Share logic
        const fileName = `patient-reports-${Date.now()}.pdf`;
        const file = new File([blob], fileName, { type: "application/pdf" });

        // Try native share
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: "Patient Reports",
              text: `${reports.length} lab reports`,
              files: [file]
            });

            toast({
              title: "✅ Reports Shared",
              description: `${reports.length} reports shared successfully`,
            });

          } catch (error) {
            if (error.name !== 'AbortError') {
              // Fallback to download
              saveAs(blob, fileName);
              toast({
                title: "✅ Reports Downloaded",
                description: "Sharing failed, PDF downloaded instead",
              });
            }
          }
        }
        // Fallback: Download and show message
        toast({
          title: "📤 PDF Ready to Share",
          description: "Download the PDF and share it via WhatsApp/Email",
        });

      } else if (action === "print") {
        // ✅ PRINT
        const url = URL.createObjectURL(blob);
        const iframe = document.createElement('iframe');
        iframe.style.display = 'none';
        iframe.src = url;
        document.body.appendChild(iframe);

        iframe.onload = () => {
          iframe.contentWindow?.print();
          setTimeout(() => {
            if (document.body.contains(iframe)) {
              document.body.removeChild(iframe);
            }
            URL.revokeObjectURL(url);
          }, 10000);
        };

        setProgress(100);

        toast({
          title: "✅ Bulk Print Initiated",
          description: `Printing ${reports.length} reports...`,
          variant: "default",
        });
      }

    } catch (error) {
      toast({
        title: `Bulk ${action} Failed`,
        description: `Could not ${action} reports`,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // ✅ Keep old functions for backward compatibility
  const handleBulkPrint = (reportIds: string[]) =>
    handleBulkAction(reportIds, "print");

  const handleBulkDownload = (reportIds: string[]) =>
    handleBulkAction(reportIds, "download");

  const handleBulkShare = (reportIds: string[]) =>
    handleBulkAction(reportIds, "share");

  const base64ToBlob = (base64: string) => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: 'application/pdf' });
  };

  const handleReportAction = async (
    action: "download" | "print" | "view" | "share",
    reports: any | any[],   // 👈 ek report ya multiple
    printMode?: "plain" | "letterhead"
  ) => {
    // ✅ CHECK IF BULK PRINT
    const reportList = Array.isArray(reports) ? reports : [reports];

    if (action === "print" && reportList.length > 1) {
      // ✅ USE BULK PRINT FOR MULTIPLE REPORTS
      const reportIds = reportList.map(r => r._id);
      await handleBulkPrint(reportIds);
      return; // Early return - don't execute single report logic
    }

    // ✅ EXISTING SINGLE REPORT LOGIC CONTINUES...

    setIsLoading(true);
    setCurrentAction(action);
    try {
      const reportList = Array.isArray(reports) ? reports : [reports]; // normalize

      for (let i = 0; i < reportList.length; i++) {
        const report = reportList[i];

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
          continue;
        }

        if (report.status === "pending") {
          toast({
            title: "Report not ready",
            description: "This report is still pending and not available for this action.",
            variant: "default",
          });
          continue;
        }

        const fullReportData = await fetchFullReportById(patientTestId);
        if (!fullReportData) continue;

        const previousResults = fullReportData.previousResults || [];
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
              previousResults,
              `Report-${finalReportPayload?.patientTest?.patient?.patientId || report._id}-${i + 1}.pdf`,
              printMode
            );
            break;
          case "print":
            await generateAndPrintPDF(finalReportPayload, previousResults, printMode);
            break;
          case "view":
            await generateAndOpenPDF(finalReportPayload, previousResults, printMode);
            break;
          case "share":
            await generateAndSharePDF(finalReportPayload, previousResults, printMode);
            break;
        }

        // stagger to avoid overload
        if (i < reportList.length - 1) {
          await new Promise(res => setTimeout(res, 300));
        }
      }
    } catch (error) {
      console.error("Report action failed:", error);
      toast({
        title: "Action failed",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      // ✅ Loading end karen
      setIsLoading(false);
      setCurrentAction(null);
    }
  };


  return {
    handleReportAction,
    handleBulkPrint,
    handleBulkDownload,
    handleBulkShare,
    generateBulkQRCodes,
    isLoading,
    progress,
    currentStage,
    currentAction,
    processingActions
  };
}
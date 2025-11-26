import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { pdf } from "@react-pdf/renderer";
import { saveAs } from "file-saver";
import { TestResultPDF } from "@labs/components/test-results/TestResultPDF";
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
  const [currentAction, setCurrentAction] = useState<"download" | "print" | "view" | "share" | null>(null);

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
        //console.warn("⚠️ Missing patientId or reportId — using fallback QR");
        return await QRCode.toDataURL(fallbackUrl, { width: 180, margin: 1 });
      }

      //  console.log("🔄 Calling API:", `/patient-access/by-patient/${patientId}`);
      const response = await apiClient.get(`/patient-access/by-patient/${patientId}`);
      //console.log("✅ API Response:", response.data);

      const { accessPin } = response.data;

      const reportUrl = `${baseUrl}/patient-login?patientId=${patientId}&pin=${accessPin}&redirectTo=/test-results/${reportId}`;
      //console.log("🎯 Final QR URL:", reportUrl);

      // ✅ Generate QR image safely
      const qrDataUrl = await QRCode.toDataURL(reportUrl, { width: 180, margin: 1 });
      return qrDataUrl;
    } catch (error) {
      console.error("❌ QR generation failed:", error.response?.data || error.message);
      // ✅ Return a base64 fallback image instead of a plain string
      return await QRCode.toDataURL(fallbackUrl, { width: 180, margin: 1 });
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
      //console.log("🔄 Generating PDF for printing...");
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
        //  console.log("✅ PDF loaded in iframe, triggering print...");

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







  const handleReportAction = async (
    action: "download" | "print" | "view" | "share",
    reports: any | any[],   // 👈 ek report ya multiple
    printMode?: "plain" | "letterhead"
  ) => {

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
    isLoading,
    currentAction
  };
}
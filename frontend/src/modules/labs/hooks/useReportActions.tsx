import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { pdf, Document as PDFDocument } from "@react-pdf/renderer";
import { saveAs } from "file-saver";
import { TestResultPDF, TestResultPDFContent } from "../components/test-results/TestResultPDF";
import { useLabBranding } from "@/hooks/useLabBranding";
import { useLabProfile } from "@/hooks/useLabProfile";
import { useAuth } from "@/contexts/AuthContext";
import { usePermission } from "@/hooks/usePermission";
import { useSignatoryDoctors } from "@/hooks/useSignatoryDoctors";
import QRCode from "qrcode";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLabFormat } from "@/hooks/useLabFormat";

type Action = "download" | "print" | "view" | "share";
type PrintMode = "plain" | "letterhead";

const sleep = (ms: number) => new Promise(res => setTimeout(res, ms));


export function useReportActions() {
  const { toast } = useToast();
  const { lab } = useLabProfile();
  const { branding } = useLabBranding();
  const { user } = useAuth();
  const { hasPermission } = usePermission();
  const { doctors: signatoryDoctors } = useSignatoryDoctors();
  const labFormat = useLabFormat();

  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStage, setCurrentStage] = useState("");
  const [currentAction, setCurrentAction] = useState<Action | null>(null);

  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const safeSet = useCallback(<T,>(setter: (v: T) => void, v: T) => {
    if (isMounted.current) setter(v);
  }, []);


  const sanitize = (s: string) =>
    s.replace(/[\/\\:*?"<>|]+/g, "").replace(/\s+/g, "_");

  const buildPatientFilename = (
    labCode: string,
    patientName: string,
    date = new Date()
  ) => {
    const safeLab = sanitize(labCode || "LAB");
    const safeName = sanitize(patientName || "Patient");

    const formattedDate = date
      .toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
      .replace(/ /g, "-");

    return `${safeLab}_${safeName}_${formattedDate}.pdf`;
  };
  const buildFilenameFromReports = (
    reports: any[],
    labCode: string
  ) => {
    if (!reports || reports.length === 0) {
      return buildPatientFilename(labCode, "Reports");
    }

    const firstPatientId = reports[0]?.patientTest?.patient?.patientId;

    const isSinglePatient = reports.every(
      r => r?.patientTest?.patient?.patientId === firstPatientId
    );

    if (isSinglePatient) {
      const patientName =
        reports[0]?.patientTest?.patient?.fullName ||
        reports[0]?.patientTest?.patient?.name ||
        "Patient";

      return buildPatientFilename(labCode, patientName);
    }

    return buildPatientFilename(
      labCode,
      `${reports.length}`
    );
  };


  const setStage = useCallback((p: number, stage: string) => {
    safeSet(setProgress, p);
    safeSet(setCurrentStage, stage);
  }, [safeSet]);

  /* ----------------- PERMISSIONS (SAFE) ----------------- */

  const ensurePermission = useCallback((action: Action) => {
    const map: Record<Action, string> = {
      download: "download_report",
      share: "share_report",
      print: "print_report",
      view: "view_reports",
    };

    try {
      const res = hasPermission(map[action]);
      if (typeof res === "boolean" && !res) {
        toast({
          title: "Permission denied",
          description: `You are not allowed to ${action} reports`,
          variant: "destructive",
        });
        return false;
      }
      return true;
    } catch (e: any) {
      toast({
        title: "Permission denied",
        description: e?.message || `You are not allowed to ${action} reports`,
        variant: "destructive",
      });
      return false;
    }
  }, [hasPermission, toast]);

  /* ----------------- QR HELPERS ----------------- */

  const patientPortalUrl = import.meta.env.VITE_PATIENT_PORTAL_URL as string | undefined;
  const baseUrl =
    (import.meta.env.VITE_FRONTEND_URL as string | undefined) ||
    (patientPortalUrl ? patientPortalUrl.replace(/\/patient-login\/?$/, "") : "http://localhost:8080");
  const fallbackLogin = patientPortalUrl || `${baseUrl}/patient-login`;

  const qrFromUrl = useCallback((url: string) => {
    return QRCode.toDataURL(url, { width: 180, margin: 1 });
  }, []);

  const buildReportUrl = useCallback((patientId: string, pin: string, reportId: string) => {
    return `${baseUrl}/patient-login?patientId=${patientId}&pin=${pin}&redirectTo=/patient/report/${reportId}`;
  }, [baseUrl]);

  // Single QR: keeps your old behavior
  const generateQR = useCallback(async (result: any) => {
    try {
      const patientId = result?.patientTest?.patient?.patientId;
      const reportId = result?._id;

      if (!patientId || !reportId) return qrFromUrl(fallbackLogin);

      const { data } = await apiClient.get(
        `/patient-access/by-patient/${patientId}`,

      );

      const url = buildReportUrl(patientId, data.accessPin, reportId);
      return qrFromUrl(url);
    } catch {
      return qrFromUrl(fallbackLogin);
    }
  }, [buildReportUrl, fallbackLogin, qrFromUrl]);

  // Bulk QR: IMPORTANT FIX (batch access pins)
  const generateBulkQRMap = useCallback(async (reports: any[]) => {
    const patientIds = Array.from(
      new Set(
        reports
          .map(r => r?.patientTest?.patient?.patientId)
          .filter(Boolean)
      )
    );

    if (patientIds.length === 0) return new Map<string, string>();

    try {
      const { data } = await apiClient.post(
        "/patient-access/batch-access-pins",
        { patientIds },

      );

      const accessPins: Record<string, string> = data?.accessPins || {};
      const map = new Map<string, string>();

      // Generate QR images in parallel (still ok — but now NO extra network calls)
      const qrJobs = reports.map(async (r) => {
        const pid = r?.patientTest?.patient?.patientId;
        const rid = r?._id;
        const pin = pid ? accessPins[pid] : null;

        if (!pid || !rid || !pin) {
          map.set(rid, await qrFromUrl(fallbackLogin));
          return;
        }

        const url = buildReportUrl(pid, pin, rid);
        map.set(rid, await qrFromUrl(url));
      });

      await Promise.all(qrJobs);
      return map;
    } catch {
      // fallback: generate login QR for all
      const map = new Map<string, string>();
      const fallback = await qrFromUrl(fallbackLogin);
      for (const r of reports) {
        map.set(r?._id, fallback);
      }
      return map;
    }
  }, [buildReportUrl, fallbackLogin, qrFromUrl]);

  

  /* ----------------- PDF HELPERS ----------------- */

  const printedMeta = useCallback(() => ({
    printedBy: user?.name || "",
    printedAt: new Date().toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    }),
  }), [user?.name]);

  const renderSingleBlob = useCallback(async (
    result: any,
    previousResults: any[],
    options?: {  // ✅ Add options parameter
      printMode?: PrintMode;
      plainMode?: boolean;
      plainSpacing?: { top: number; bottom: number };
    }
  ) => {
    setStage(40, "Generating QR code...");
    const qrImage = await generateQR(result);

    setStage(70, "Creating PDF...");
    const finalDoctors = signatoryDoctors;
    const blob = await pdf(
      <TestResultPDF
        result={result}
        previousResults={previousResults}
        branding={branding}
        plainMode={options?.plainMode}
        plainSpacing={options?.plainSpacing}
        doctors={finalDoctors}
        qrImage={qrImage}
        printedMeta={printedMeta()}
        formatters={{
          formatDate: labFormat.formatDate,
          formatDateTime: labFormat.formatDateTime,
          sampleCollectionEnabled: labFormat.sampleCollectionEnabled,
          sampleCollectionMode: labFormat.sampleCollectionMode,
        }}
      />
    ).toBlob();

    return blob;
  }, [branding, signatoryDoctors, generateQR, printedMeta, setStage, labFormat]);

  const printBlobViaIframe = useCallback(async (blob: Blob) => {
    const url = URL.createObjectURL(blob);

    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

    // ✅ ONLY iOS Safari → new tab
    const useNewTab = isIOS && isSafari;

    if (useNewTab) {
      return new Promise<void>((resolve) => {
        const win = window.open(url, "_blank");

        if (!win) {
          toast({
            title: "Popup Blocked",
            description: "Please allow popups to print",
            variant: "destructive",
          });
          URL.revokeObjectURL(url);
          resolve();
          return;
        }

        win.addEventListener("load", () => {
          setTimeout(() => win.print(), 500);
        });

        setTimeout(() => {
          URL.revokeObjectURL(url);
          resolve();
        }, 30000);
      });
    }

    // Desktop (Chrome, Firefox, Edge, macOS Safari)
    return new Promise<void>((resolve, reject) => {
      const iframe = document.createElement("iframe");
      iframe.style.position = "fixed";
      iframe.style.left = "-9999px";
      iframe.style.top = "-9999px";
      iframe.style.width = "1px";
      iframe.style.height = "1px";

      let cleaned = false;
      let fallbackTimer: number | null = null;

      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        if (fallbackTimer) window.clearTimeout(fallbackTimer);
        try {
          if (iframe.parentNode) document.body.removeChild(iframe);
        } catch { }
        URL.revokeObjectURL(url);
        resolve();
      };

      const onAfterPrint = () => {
        window.removeEventListener("afterprint", onAfterPrint);
        cleanup();
      };

      iframe.onload = () => {
        try {
          window.addEventListener("afterprint", onAfterPrint, { once: true });
          fallbackTimer = window.setTimeout(cleanup, 60000);

          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (e) {
          window.removeEventListener("afterprint", onAfterPrint);
          cleanup();
          reject(e);
        }
      };

      iframe.onerror = () => {
        window.removeEventListener("afterprint", onAfterPrint);
        cleanup();
        reject(new Error("Failed to load PDF"));
      };

      iframe.src = url;
      document.body.appendChild(iframe);
    });
  }, [toast]);


  /* ----------------- BULK ----------------- */

  const handleBulkAction = useCallback(async (
    reportIds: string[],
    action: Exclude<Action, "view">,
    printMode?: PrintMode,
    plainSpacing?: { top: number; bottom: number }
  ) => {
    if (!reportIds.length) return;
    if (isLoading) return; // prevent double-click
    if (!ensurePermission(action)) return;

    safeSet(setIsLoading, true);
    safeSet(setCurrentAction, action);
    setStage(10, "Fetching reports...");

    try {
      const { data: reports } = await apiClient.post(
        "/test-results/bulk-fetch-report",
        {
          reportIds,
          includePreviousResults: true,
          includePaymentInfo: true,
        },

      );

      if (!Array.isArray(reports) || reports.length === 0) {
        throw new Error("No reports found");
      }

      setStage(30, `Loaded ${reports.length} reports`);
      setStage(45, "Generating QR codes...");

      const qrMap = await generateBulkQRMap(reports);

      setStage(70, "Generating PDF document...");
      const finalDoctors = signatoryDoctors;

      const blob = await pdf(
        <PDFDocument>
          {reports.map((r, i) => (
            <TestResultPDFContent
              key={r?._id || i}
              result={r}
              previousResults={r.previousResults || []}
              branding={branding}
              plainMode={printMode === "plain"}
              plainSpacing={plainSpacing}
              doctors={finalDoctors}
              qrImage={qrMap.get(r?._id) || ""}
              printedMeta={printedMeta()}
              formatters={{
                formatDate: labFormat.formatDate,
                formatDateTime: labFormat.formatDateTime,
                sampleCollectionEnabled: labFormat.sampleCollectionEnabled,
              }}
            />
          ))}
        </PDFDocument>
      ).toBlob();

      setStage(90, "Finalizing...");

      if (action === "download") {
        const filename = buildFilenameFromReports(
          reports,
          lab?.shortCode || "LAB"
        );

        saveAs(blob, filename);

        toast({ title: "✅ Download Complete", description: `${reports.length} reports downloaded` });
      }

      if (action === "print") {
        printBlobViaIframe(blob);
        toast({ title: "✅ Print Initiated", description: `Printing ${reports.length} reports...` });
      }

      if (action === "share") {
        const filename = buildFilenameFromReports(
          reports,
          lab?.shortCode || "LAB"
        );
        const file = new File([blob], filename, { type: "application/pdf" });

        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              title: "Lab Reports",
              text: `${reports.length} laboratory reports`,
              files: [file],
            });
            toast({ title: "✅ Reports Shared", description: `${reports.length} reports shared successfully` });
          } catch (e: any) {
            if (e?.name !== "AbortError") {
              saveAs(blob, filename);
              toast({ title: "✅ Downloaded Instead", description: "Sharing failed, file downloaded instead" });
            }
          }
        } else {
          saveAs(blob, filename);
          toast({ title: "📤 PDF Ready", description: "Downloaded. Share manually via email/WhatsApp." });
        }
      }

      setStage(100, "Complete");
    } catch (err: any) {
      console.error("Bulk action error:", err);
      toast({
        title: "Action failed",
        description: err?.message || "Please try again",
        variant: "destructive",
      });
      // do NOT force 100 on failure
      setStage(0, "");
    } finally {
      safeSet(setIsLoading, false);
      safeSet(setCurrentAction, null);
      setTimeout(() => {
        safeSet(setProgress, 0);
        safeSet(setCurrentStage, "");
      }, 800);
    }
  }, [
    branding, signatoryDoctors, ensurePermission, generateBulkQRMap,
    isLoading, printedMeta, printBlobViaIframe, safeSet,
    setStage, toast, labFormat,
  ]);

  /* ----------------- SINGLE ----------------- */

  const handleReportAction = useCallback(async (
    action: Action,
    reports: any | any[],
    options?: {
      printMode?: PrintMode; // "plain" | "letterhead"
      plainMode?: boolean;   // true/false
      plainSpacing?: { top: number; bottom: number };
    }
  ) => {
    const list = Array.isArray(reports) ? reports : [reports];
    const printMode = options?.printMode;
    const plainMode = options?.plainMode;
    const plainSpacing = options?.plainSpacing;

    // Bulk print shortcut
    if (action === "print" && list.length > 1) {
      return handleBulkAction(list.map(r => r._id), "print", printMode, plainSpacing);
    }

    if (isLoading) return;
    if (!ensurePermission(action)) return;

    safeSet(setIsLoading, true);
    safeSet(setCurrentAction, action);
    setStage(10, "Starting...");

    try {
      for (let i = 0; i < list.length; i++) {
        const report = list[i];
        setStage(20, `Processing report ${i + 1}/${list.length}...`);

        if (report?.status === "pending") {
          toast({ title: "Report not ready", description: "This report is still pending" });
          continue;
        }

        const patientTestId = report?.patientTest?._id;
        if (!patientTestId) {
          toast({ title: "Invalid report", description: "Missing patient test info", variant: "destructive" });
          continue;
        }

        setStage(30, "Fetching full report...");
        const { data: fullReport } = await apiClient.get(
          `/test-results/by-patient-test/${patientTestId}`,

        );

        const blob = await renderSingleBlob(fullReport, fullReport.previousResults || [], options);

        if (action === "download") {
          const filename = buildPatientFilename(
            lab?.shortCode || "LAB",
            fullReport.patientTest.patient.fullName
          );

          saveAs(blob, filename);
        }

        if (action === "print") {
          printBlobViaIframe(blob);
        }

        if (action === "view") {
          const url = URL.createObjectURL(blob);
          window.open(url, "_blank");
          setTimeout(() => URL.revokeObjectURL(url), 7000);
        }

        if (action === "share") {
          const filename = buildPatientFilename(
            lab?.shortCode || "LAB",
            fullReport.patientTest.patient.fullName
          );

          const file = new File([blob], filename, { type: "application/pdf" });

          if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
              await navigator.share({ title: "Lab Report", files: [file] });
            } catch (e: any) {
              if (e?.name !== "AbortError") toast({ title: "Sharing failed", variant: "default" });
            }
          } else {
            toast({
              title: "Sharing not supported",
              description: "Your device doesn't support direct sharing",
              variant: "destructive",
            });
          }
        }
      }

      toast({ title: "✅ Action Completed", description: `Processed ${list.length} report(s)` });
      setStage(100, "Complete");
    } catch (err) {
      console.error("Report action error:", err);
      toast({ title: "Action failed", description: "Please try again", variant: "destructive" });
      setStage(0, "");
    } finally {
      safeSet(setIsLoading, false);
      safeSet(setCurrentAction, null);
      setTimeout(() => {
        safeSet(setProgress, 0);
        safeSet(setCurrentStage, "");
      }, 800);
    }
  }, [
    ensurePermission, handleBulkAction, isLoading, printBlobViaIframe,
    renderSingleBlob, safeSet, setStage, toast, lab, labFormat,
  ]);

  return {
    handleReportAction,
    handleBulkPrint: (ids: string[], m?: PrintMode, s?: { top: number; bottom: number }) =>
      handleBulkAction(ids, "print", m, s),
    handleBulkDownload: (ids: string[]) => handleBulkAction(ids, "download"),
    handleBulkShare: (ids: string[]) => handleBulkAction(ids, "share"),
    isLoading,
    progress,
    currentStage,
    currentAction,
  };
}

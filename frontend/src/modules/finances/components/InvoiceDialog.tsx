import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Printer } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";
import { QRCodeCanvas } from "qrcode.react";
import { pdf } from "@react-pdf/renderer";
import { useLabFormat } from "@/hooks/useLabFormat";
import { useLabBranding } from "@/hooks/useLabBranding";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { generateQRCodeBase64 } from "../utils/barcodeGenerator";
import { apiClient } from "@/lib/api";
import { registerPDFFonts } from "@/lib/pdfFonts";
import InvoicePDF from "./InvoicePDF";
import { calculateInvoiceAmounts } from "../hooks/invoiceCalculations";

// WhatsApp Icon Component
function WhatsAppIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" width="18" height="18" aria-hidden="true" {...props}>
      <path
        d="M19.11 17.48c-.3-.15-1.76-.86-2.03-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.95 1.16-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.47.13-.62.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.57-.49-.5-.67-.5h-.57c-.2 0-.52.08-.8.37-.27.3-1.05 1.03-1.05 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.1 3.2 5.1 4.49.71.31 1.27.5 1.7.64.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.08-.12-.27-.2-.57-.35z"
        fill="currentColor"
      />
      <path
        d="M16 3.2A12.77 12.77 0 0 0 3.2 16c0 2.24.6 4.43 1.74 6.36L3 29l6.81-1.76A12.7 12.7 0 0 0 16 28.8 12.77 12.77 0 0 0 28.8 16 12.77 12.77 0 0 0 16 3.2zm0 22.93c-2.2 0-4.25-.64-6-1.86l-.43-.28-4 .99 1.06-3.9-.3-.45A10.7 10.7 0 1 1 26.7 16 10.72 10.72 0 0 1 16 26.13z"
        fill="currentColor"
      />
    </svg>
  );
}

interface InvoiceDialogProps {
  open: boolean;
  onClose: () => void;
  onBackToEdit?: () => void;
  onSuccess?: () => void;
  patient: any;
  tests: any[];
  invoice?: any;
  showCloseConfirm?: boolean;
  closeConfirmMessage?: string;
  appliedPackage?: any | null;
  selectionMode?: "tests" | "packages";
}

const InvoiceDialog: React.FC<InvoiceDialogProps> = ({
  open,
  onClose,
  onBackToEdit,
  patient,
  tests,
  invoice = null,
  showCloseConfirm = true,
  closeConfirmMessage = "Invoice hasn't been printed yet.",
  appliedPackage = null,
  selectionMode = "tests",
}) => {
  const { user } = useAuth();
  const { branding } = useLabBranding();
  const { formatCurrency, formatDate, formatDateTime, settings, sampleCollectionEnabled, sampleCollectionMode } = useLabFormat();
  const [layoutDialogOpen, setLayoutDialogOpen] = useState(false);
  const [selectedLayout, setSelectedLayout] = useState<"80mm" | "A5" | "A4" | "A4Half">("A4Half");
  const [logoBase64, setLogoBase64] = useState<string | null>(null);
  const [accessPin, setAccessPin] = useState("");
  const [printed, setPrinted] = useState(false);
  const [printedAt, setPrintedAt] = useState<Date | null>(null);
  const [showCloseConfirmDialog, setShowCloseConfirmDialog] = useState(false);
  const API_BASE_URL = "http://localhost:8080";
  const patientPortalUrl = import.meta.env.VITE_PATIENT_PORTAL_URL as string | undefined;
  const baseUrl =
    (import.meta.env.VITE_FRONTEND_URL as string | undefined) ||
    (patientPortalUrl ? patientPortalUrl.replace(/\/patient-login\/?$/, "") : API_BASE_URL);
  const PATIENT_PORTAL_URL = import.meta.env.VITE_PATIENT_PORTAL_URL;

  const isValidContactNumber = (contact: string): boolean => {
    if (!contact || contact.trim() === '') return false;
    const trimmed = contact.trim().toUpperCase();
    const invalidValues = ['N/A', 'NULL', 'NOT AVAILABLE', 'NA', '-', '--'];
    return !invalidValues.includes(trimmed);
  };

  const [patientTests, setPatientTests] = useState<any[]>([]);
  const [loadingPatientTests, setLoadingPatientTests] = useState(false);

  const shouldShowWhatsApp = isValidContactNumber(patient.contactNumber);
  const [qrBase64, setQrBase64] = useState<string | null>(null);

  const invoiceNumber = invoice?.invoiceNumber ?? null;
  const shouldFetch =
    open &&
    !!invoiceNumber &&
    (sampleCollectionMode === "basic" || sampleCollectionMode === "advanced");

  const resolvedConfig = branding?.letterheadConfig
    ? {
      ...branding.letterheadConfig,
      logoSlots: branding.letterheadConfig.logoSlots?.map((slot: any) =>
        slot.type === "primary" ? { ...slot, url: logoBase64 ?? slot.url } : slot
      ),
    }
    : undefined;

  useEffect(() => {
    if (!shouldFetch) return;

    let cancelled = false;
    setLoadingPatientTests(true);

    apiClient
      .get(`/patient-test/by-invoice/${invoiceNumber}`)
      .then(res => {
        if (!cancelled)
          setPatientTests(res.data?.patientTests || res.data || []);
      })
      .catch(() => {
        if (!cancelled) setPatientTests([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingPatientTests(false);
      });

    return () => { cancelled = true; };

  }, [open, invoiceNumber, sampleCollectionMode]);

  useEffect(() => {
    let cancelled = false;

    const generateQR = async () => {
      if (!accessPin || !patient?.patientId) return;

      try {
        const qr = await generateQRCodeBase64(
          `${baseUrl}/patient-login?patientId=${patient.patientId}&pin=${accessPin}`
        );

        if (!cancelled) {
          setQrBase64(qr);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("QR generation failed:", error);
        }
      }
    };

    generateQR();

    return () => {
      cancelled = true;
    };
  }, [accessPin, patient?.patientId, baseUrl]);



  useEffect(() => {
    if (!open) return;

    const fetchAccessPin = async () => {
      try {
        if (invoice?._id) {
          const res = await apiClient.get(`/patient-access/by-invoice/${invoice._id}`);
          setAccessPin(res.data.accessPin);
          return;
        }

        if (patient?.patientId) {
          const res = await apiClient.get(`/patient-access/by-patient/${patient.patientId}`);
          setAccessPin(res.data.accessPin);
        }
      } catch (error) {
        console.error("Error fetching access pin:", error);
      }
    };

    fetchAccessPin();
  }, [open, invoice?._id, patient?.patientId]);

  useEffect(() => {
    const fetchLogo = async () => {
      if (!branding?.logoUrl) return;
      try {
        const res = await fetch(branding.logoUrl);
        const blob = await res.blob();
        const reader = new FileReader();
        reader.onloadend = () => setLogoBase64(reader.result as string);
        reader.readAsDataURL(blob);
      } catch (err) {
        console.error("Failed to load logo", err);
      }
    };
    fetchLogo();
  }, [branding?.logoUrl]);

  const handleClose = () => {
    if (!printed && showCloseConfirm) {
      setShowCloseConfirmDialog(true);
    } else {
      onClose();
    }
  };

  const pricing = calculateInvoiceAmounts({
    tests,
    invoice,
    appliedPackage,
    selectionMode,
    discountType: invoice?.discountType || "percentage",
    discount: invoice?.discount || 0,
    fixedDiscount: invoice?.fixedDiscount || 0,
  });

  const handleWhatsAppShare = () => {
    const number = patient.contactNumber
      ?.replace(/^\+?92/, "92")
      ?.replace(/^0/, "92");

    const message = encodeURIComponent(
      `Assalam o Alaikum Dear ${patient.fullName},\n\n${branding?.name || "Lab"
      } visit krany ka shukriya!\n\nAap ke tests successfully register ho chuke hain.\n\n🔗 Patient Portal: ${PATIENT_PORTAL_URL}\nLogin ID: ${patient.patientId}\nPIN: ${accessPin}\n\nAap invoice par diye gaye QR code ko scan kar ke bhi report access kar sakte hain.`
    );

    window.open(`https://wa.me/${number}?text=${message}`, "_blank");
  };
  const displayTests =
    patientTests.length > 0 ? patientTests : tests;
  const referredByName =
    displayTests?.[0]?.referredByName || null;


  const handlePrint = async (layout: "80mm" | "A5" | "A4" | "A4Half") => {
    try {
      const printTime = new Date();
      registerPDFFonts();
      const blob = await pdf(
        <InvoicePDF
          patient={patient}
          accessPin={accessPin || ""}
          tests={displayTests}
          invoice={invoice}
          pricing={pricing}
          formatCurrency={formatCurrency}
          formatDate={formatDate}
          formatDateTime={formatDateTime}
          layout={layout}
          logoBase64={logoBase64}
          branding={{ ...branding, letterheadConfig: resolvedConfig }}
          qrCodeBase64={qrBase64}
          baseUrl={baseUrl}
          printedBy={user?.name || user?.email || "System"}
          printedAt={printTime}
          referredByName={referredByName}
          sampleCollectionType={displayCollection !== "-" && displayCollection !== "LOADING..."
            ? displayCollection
            : undefined

          }
        />
      ).toBlob();

      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (win) {
        win.focus();
        setPrinted(true); // Mark as printed
        setPrintedAt(printTime);
        // Try to print
        try {
          win.print();
        } catch (printError) {
          console.error("Print dialog failed:", printError);
          // If print fails, still mark as printed
        }

        // Auto-close after a delay

      }
    } catch (error) {
      console.error("PDF generation failed:", error);
      alert("Unable to generate PDF. Please try again.");
    }
  };

  const handleDownload = async () => {
    try {
      const printTime = new Date();
      registerPDFFonts(); 
      const blob = await pdf(
        <InvoicePDF
          patient={patient}
          accessPin={accessPin || ""}
          tests={displayTests}
          invoice={invoice}
          pricing={pricing}
          formatCurrency={formatCurrency}
          formatDate={formatDate}
          formatDateTime={formatDateTime}
          layout={selectedLayout}
          logoBase64={logoBase64}
          branding={{ ...branding, letterheadConfig: resolvedConfig }}
          qrCodeBase64={qrBase64}
          baseUrl={baseUrl}
          printedBy={user?.fullName || user?.email || "System"}
          printedAt={printTime}
          referredByName={referredByName}

        />
      ).toBlob();

      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `Invoice_${patient.patientId}_${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);

      setPrinted(true);
      setPrintedAt(printTime);
    } catch (error) {
      console.error("Download failed:", error);
      alert("Unable to download invoice. Please try again.");
    }
  };

  // ✅ Basic mode: derive sample collection label from fetched patientTests
  const collectionTypes = Array.from(
    new Set(
      (patientTests || [])
        .map((t) => t?.sampleCollectionType)
        .filter(Boolean)
    )
  );

  const displayCollection =
    loadingPatientTests
      ? "LOADING..."
      : collectionTypes.length === 1
        ? String(collectionTypes[0]).toUpperCase()
        : collectionTypes.length > 1
          ? "MULTIPLE"
          : "-";

  return (
    <>
      {/* Print Layout Selection Dialog - FIXED */}
      <Dialog open={layoutDialogOpen} onOpenChange={setLayoutDialogOpen}>
        <DialogContent className="max-w-md dark:bg-gray-900 dark:border-gray-700">
          <DialogHeader>
            <DialogTitle className="dark:text-white">Select Print Layout</DialogTitle>
          </DialogHeader>

          <RadioGroup
            value={selectedLayout}
            onValueChange={(val: "80mm" | "A5" | "A4" | "A4Half") => setSelectedLayout(val)}
          >
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="A4Half" id="r4" className="dark:border-gray-400 dark:data-[state=checked]:bg-blue-600" />
                <Label htmlFor="r4" className="font-medium dark:text-white">
                  A4 Half Landscape (Recommended)
                </Label>
              </div>

              {/* ✅ FIXED: 80mm button */}
              <div className="flex items-center space-x-2">
                <RadioGroupItem
                  value="80mm"
                  id="r1"
                  className="dark:border-gray-400 dark:data-[state=checked]:bg-blue-600"
                />
                <Label htmlFor="r1" className="dark:text-white">80mm Receipt</Label>
              </div>

              <div className="flex items-center space-x-2">
                <RadioGroupItem value="A5" id="r2" className="dark:border-gray-400 dark:data-[state=checked]:bg-blue-600" />
                <Label htmlFor="r2" className="dark:text-white">A5 Layout</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="A4" id="r3" className="dark:border-gray-400 dark:data-[state=checked]:bg-blue-600" />
                <Label htmlFor="r3" className="dark:text-white">A4 Full Page</Label>
              </div>
            </div>
          </RadioGroup>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              variant="ghost"
              onClick={() => setLayoutDialogOpen(false)}
              className="dark:text-white dark:hover:bg-gray-800"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                handlePrint(selectedLayout);
                setLayoutDialogOpen(false);
              }}
            >
              Print Now
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Close Confirmation Dialog */}
      <Dialog open={showCloseConfirmDialog} onOpenChange={setShowCloseConfirmDialog}>
        <DialogContent className="dark:bg-gray-900 dark:border-gray-700">
          <DialogHeader>
            <DialogTitle className="dark:text-white">Close Invoice?</DialogTitle>
          </DialogHeader>
          <div className="py-4 dark:text-white">
            Are you sure you want to close? <br />
            <b>{closeConfirmMessage}</b>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              onClick={() => setShowCloseConfirmDialog(false)}
              className="dark:text-white dark:hover:bg-gray-800"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setShowCloseConfirmDialog(false);
                onClose();
              }}
            >
              Yes, Close Anyway
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Main Invoice Dialog */}
      <Dialog
        open={open}
        onOpenChange={(val) => {
          if (!val) handleClose();
        }}
      >
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto dark:bg-gray-900 dark:border-gray-700">
          <DialogHeader>
            <div className="flex items-center justify-between mb-4">
              {onBackToEdit && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="px-3 py-2 flex items-center gap-2 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700"
                  onClick={() => onBackToEdit?.()}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to Edit</span>
                </Button>
              )}
              <DialogTitle className="text-lg font-bold dark:text-white">
                Invoice Summary
              </DialogTitle>
              <div className="w-20"></div>
            </div>
          </DialogHeader>

          {/* Compact Patient Info */}
          <div className="grid grid-cols-3 gap-3 text-sm mb-4 p-3 bg-blue-50 rounded-lg dark:bg-blue-900/20">
            <div>
              <p className="font-semibold text-xs dark:text-blue-200">Invoice #</p>
              <p className="dark:text-white">{invoice?.invoiceNumber || "N/A"}</p>
            </div>
            <div>
              <p className="font-semibold text-xs dark:text-blue-200">Reference #</p>
              <p className="dark:text-white">{invoice?.referenceId || "N/A"}</p>
            </div>
            <div>
              <p className="font-semibold text-xs dark:text-blue-200">Patient ID</p>
              <p className="dark:text-white">{patient.patientId}</p>
            </div>
            <div>
              <p className="font-semibold text-xs dark:text-blue-200">Date</p>
              <p className="dark:text-white">{formatDate(invoice?.createdAt || new Date())}</p>
            </div>
            <div className="col-span-2">
              <p className="font-semibold text-xs dark:text-blue-200">Name</p>
              <p className="dark:text-white">{patient.fullName}</p>
            </div>
            <div>
              <p className="font-semibold text-xs dark:text-blue-200">Status</p>
              <span className={`font-semibold ${invoice?.paymentStatus === 'Paid' ? 'text-green-600 dark:text-green-400' :
                invoice?.paymentStatus === 'Partially Paid' ? 'text-orange-600 dark:text-orange-400' : 'text-red-600 dark:text-red-400'
                }`}>
                {invoice?.paymentStatus || 'Unpaid'}
              </span>
            </div>
            <div>
              {sampleCollectionEnabled ? (
                <div>
                  <p className="font-semibold text-xs dark:text-blue-200">Sample Collection</p>
                  <p className="dark:text-white">{displayCollection}</p>
                </div>
              ) : null}
            </div>
          </div>

          {/* Compact Tests Table */}
          <div className="mb-4">
            {invoice?.packageName && (
              <div className="mb-2 p-2 rounded-md bg-purple-50 text-purple-800 dark:bg-purple-900/30 dark:text-purple-200">
                <span className="font-semibold">Health Package:</span>{" "}
                {invoice.packageName}
              </div>
            )}
            <h3 className="text-sm font-semibold mb-2 dark:text-white">
              {invoice?.packageName
                ? `Included Tests (${tests.length})`
                : `Tests Conducted (${tests.length})`
              }
            </h3>
            <div className="border rounded-lg overflow-hidden dark:border-gray-600">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="text-left p-2 w-8 dark:text-white">#</th>
                    <th className="text-left p-2 dark:text-white">Test Name</th>
                    <th className="text-center p-2 w-28 dark:text-white">Required Time</th>
                    <th className="text-right p-2 w-20 dark:text-white">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {(patientTests.length > 0 ? patientTests : tests).map((test, i) => (
                    <tr key={i} className="border-t dark:border-gray-600">
                      <td className="p-2 dark:text-white">{i + 1}</td>
                      <td
                        className={
                          `p-2 dark:text-white ` +
                          (test.status === "cancelled" ? "line-through text-red-500" : "")
                        }
                      >
                        {test.testName || test.name}
                      </td>

                      <td className="p-2 text-center dark:text-white">
                        {test.timeRequired ? test.timeRequired : "-"}
                      </td>

                      <td
                        className={
                          `p-2 text-right dark:text-white ` +
                          (test.status === "cancelled" ? "line-through text-red-500" : "")
                        }
                      >
                        {test.isFromPackage ? "-" : formatCurrency(test.price)}
                      </td>


                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Compact Totals */}
          <div className="space-y-2 text-sm mb-4 p-3 bg-gray-50 rounded-lg dark:bg-gray-800">
            <div className="flex justify-between dark:text-white">
              <span>Subtotal:</span>
              <span className="text-blue-600 dark:text-blue-400">
                {formatCurrency(pricing.subtotal)}
              </span>
            </div>

            <div className="flex justify-between dark:text-white">
              <span>Discount:</span>
              <span>
                {invoice?.packageName
                  ? "Included in Package"
                  : invoice?.discountType === "fixed"
                    ? `Rs. ${invoice?.fixedDiscount || 0}`
                    : `${invoice?.discount ?? 0}%`
                }
              </span>
            </div>

            <div className="flex justify-between font-semibold text-base border-t pt-2 dark:border-gray-600">
              <span className="dark:text-white">Total Amount:</span>
              <span className="text-blue-600 dark:text-blue-400">
                {formatCurrency(pricing.total)}
              </span>
            </div>

            {invoice?.paymentStatus === "Partially Paid" && (
              <>
                <div className="flex justify-between text-green-600 dark:text-green-400">
                  <span>Paid:</span>
                  <span>{formatCurrency(invoice?.paidAmount || 0)}</span>
                </div>
                <div className="flex justify-between text-red-600 dark:text-red-400 font-semibold">
                  <span>Due:</span>
                  <span>{formatCurrency(Math.max((invoice?.totalAmount || 0) - (invoice?.paidAmount || 0), 0))}</span>
                </div>
              </>
            )}
          </div>

          {/* QR Code Section */}
          <div className="flex items-center gap-4 p-3 bg-green-50 rounded-lg mb-4 dark:bg-green-900/20">
            <div className="flex-shrink-0">
              <QRCodeCanvas
                value={`${baseUrl}/patient-login?patientId=${patient.patientId}&pin=${accessPin}`}
                size={80}
              />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm mb-1 dark:text-white">Online Report Access</p>
              <p className="text-xs text-gray-600 mb-1 dark:text-gray-400">
                <span className="font-medium dark:text-gray-300">URL:</span> {baseUrl}/patient-login
              </p>
              <p className="text-xs text-gray-600 mb-1 dark:text-gray-400">
                <span className="font-medium dark:text-gray-300">Login ID:</span> {patient.patientId}
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                <span className="font-medium dark:text-gray-300">PIN:</span> {accessPin || "Loading..."}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2 pt-4 border-t dark:border-gray-600">
            <Button
              size="sm"
              onClick={() => setLayoutDialogOpen(true)}
              className="flex items-center gap-2 flex-1 min-w-[120px]"
            >
              <Printer className="w-4 h-4" />
              Print
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={handleDownload}
              className="flex items-center gap-2 flex-1 min-w-[120px] dark:border-gray-600 dark:text-white dark:hover:bg-gray-800"
            >
              <Download className="w-4 h-4" />
              Download
            </Button>

            {shouldShowWhatsApp && (
              <Button
                size="sm"
                className="bg-[#25D366] hover:bg-[#20b954] text-white gap-2 flex-1 min-w-[120px]"
                onClick={handleWhatsAppShare}
              >
                <WhatsAppIcon />
                WhatsApp
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default InvoiceDialog;

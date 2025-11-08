import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Printer, Share2 } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { QRCodeCanvas } from "qrcode.react";
import {
  pdf,
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";
import { useLabFormat } from "@/hooks/useLabFormat";
import { useLabBranding } from "@/hooks/useLabBranding";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { NurrixLogoBase64 } from "@/constants/NurrixLogo";
import { generateQRCodeBase64 } from "../utils/barcodeGenerator";
import { apiClient } from "@/lib/api";
import { calculateAge } from "@/lib/utils";
import { registerPDFFonts, PDF_FONTS } from '@/lib/pdfFonts';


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
}

// PDF Styles (unchanged - PDF print layout remains same)
const styles = StyleSheet.create({
  page: {
    padding: 15,
    fontSize: 10,
    fontFamily: "Helvetica",
    position: "relative",
  },
  a4HalfPage: {
    padding: 10,
    fontSize: 9,
    fontFamily: "Helvetica",
    position: "relative",
  },
  header: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 6,
    textAlign: "center"
  },
  section: {
    marginBottom: 8
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 3,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottom: 1,
    paddingBottom: 4,
    marginBottom: 4,
    borderBottomColor: '#000',
    borderBottomWidth: 1,
  },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 3,
    paddingVertical: 2,
  },
  bold: {
    fontWeight: 700
  },
  amountBox: {
    backgroundColor: "#f5f5f5",
    padding: 8,
    marginTop: 6,
    borderRadius: 4,
    border: "1pt solid #ddd",
  },
  watermark: {
    position: "absolute",
    top: "40%",
    left: "10%",
    fontSize: 48,
    color: "red",
    opacity: 0.15,
    transform: "rotate(-25deg)",
    fontWeight: "bold",
  },
  logo: {
    height: 50,
    marginBottom: 8,
    alignSelf: "center",
  },
  labflowLogo: {
    position: "absolute",
    bottom: 15,
    right: 20,
    width: 45,
    height: 45,
    opacity: 0.9,
  },
  halfPageContainer: {
    flexDirection: "row",
    width: "100%",
    height: "100%",
  },
  halfPage: {
    width: "50%",
    padding: 8,
    borderRight: "1pt dashed #ccc",
  },
  copyLabel: {
    textAlign: "center",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 6,
    backgroundColor: "#f0f0f0",
    padding: 3,
    borderRadius: 3,
  },
});

// PDF Component (unchanged)
const InvoicePDF = ({
  patient,
  accessPin,
  tests,
  discount,
  totalAmount,
  invoice,
  formatCurrency,
  formatDate,
  layout,
  logoBase64,
  branding,
}: InvoiceDialogProps & {
  accessPin?: string;
  formatCurrency: (amount: number) => string;
  formatDate: (date: Date | string) => string;
  layout: "A5" | "receipt" | "A4" | "A4Half";
  logoBase64?: string | null;
  branding?: any;
}) => {
  const total = tests.reduce((sum, t) => sum + (t.price || 0), 0);
  const paid = invoice?.paidAmount || 0;
  const due = Math.max((invoice?.totalAmount || 0) - paid, 0);

  const API_BASE_URL = "http://localhost:8080";
  const baseUrl = import.meta.env.VITE_FRONTEND_URL || API_BASE_URL;
  const qrString = `${baseUrl}/patient-login?patientId=${patient.patientId}&pin=${accessPin}`;
  const qrImageBase64 = generateQRCodeBase64(qrString);

  const getUrduFontFamily = () => {
    // console.log("🔤 Using Urdu font:", PDF_FONTS.urdu);
    return PDF_FONTS.urdu;

  };


  const getPageSize = () => {
    switch (layout) {
      case "receipt": return { width: 226.77, height: 600 };
      case "A5": return "A5";
      case "A4Half": return { width: 595.28, height: 841.89 };
      case "A4":
      default: return "A4";
    }
  };

  const renderInvoiceContent = (copyType?: "patient" | "lab") => (
    <View style={layout === "A4Half" ? { padding: 6 } : {}}>
      {layout === "A4Half" && (
        <Text style={styles.copyLabel}>
          {copyType === "patient" ? "PATIENT COPY" : "LAB COPY"}
        </Text>
      )}

      <View style={[styles.section, { alignItems: "center" }]}>
        {logoBase64 && (
          <Image
            src={logoBase64}
            style={[
              styles.logo,
              layout === "A4Half" && { height: 35, marginBottom: 4 }
            ]}
          />
        )}
        {/* ✅ Lab Name Display - English & Urdu */}
        {branding?.name && (
          <>
            {/* English Name */}
            {branding.showEnglishName !== false && (
              <Text style={[
                styles.header,
                layout === "A4Half" && { fontSize: 12 }
              ]}>
                {branding.name}
              </Text>
            )}

            {/* Urdu Name */}
            {branding.enableUrduSupport && branding.showUrduName && branding.nameUrdu && (
              <Text style={[
                styles.header,
                layout === "A4Half" && { fontSize: 12 },
                {
                  fontFamily: getUrduFontFamily(),
                  direction: 'rtl',
                  textAlign: 'center'
                }
              ]}>
                {branding.nameUrdu}
              </Text>
            )}
          </>
        )}
        {branding?.tagline && (
          <Text style={{
            fontStyle: "italic",
            color: "#555",
            fontSize: layout === "A4Half" ? 8 : 9,
            marginBottom: 2
          }}>
            {branding.tagline}
          </Text>
        )}
        {/* ✅ Address Display - English & Urdu */}
        {branding?.address && (
          <>
            {/* English Address */}
            {branding.showEnglishAddress !== false && (
              <Text style={{ fontSize: layout === "A4Half" ? 8 : 9 }}>
                {branding.address}
              </Text>
            )}

            {/* Urdu Address */}
            {/* {branding.enableUrduSupport && branding.showUrduAddress && branding.addressUrdu && (
              <Text style={{
                fontSize: layout === "A4Half" ? 8 : 9,
                fontFamily: getUrduFontFamily(),
                direction: 'rtl', // ✅ Yeh zaroori hai
                textAlign: 'center',
                marginBottom: 2, // ✅ Spacing ke liye
                lineHeight: 1.4 // ✅ Better readability
              }}>
                {branding.addressUrdu}
              </Text>
            )} */}
          </>
        )}
        {branding?.contact && (
          <Text style={{ fontSize: layout === "A4Half" ? 8 : 9 }}>
            Contact: {branding.contact}
          </Text>
        )}
      </View>

      {invoice?.paymentStatus !== "Paid" && (
        <Text style={styles.watermark}>
          {invoice?.paymentStatus === "Partially Paid" ? "PARTIALLY PAID" : "UNPAID"}
        </Text>
      )}

      <View style={styles.section}>
        <Text style={[
          styles.header,
          { textAlign: "left", fontSize: layout === "A4Half" ? 10 : 12 }
        ]}>
          Client Information
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {[
            ["Patient ID", patient.patientId],
            ["Name", patient.fullName],
            ["Age/Gender", `${calculateAge(patient.dateOfBirth)}/${patient.gender}`],
            ["Contact", patient.contactNumber],
            ["Date", formatDate(invoice?.createdAt || new Date())],
            ["Invoice #", invoice?.invoiceNumber || "N/A"],
            ["Reference #", invoice?.referenceId || "N/A"],
          ].map(([label, value], idx) => (
            <View key={idx} style={{
              width: layout === "A4Half" ? "50%" : "33.33%",
              marginBottom: 2
            }}>
              <Text style={{ fontSize: layout === "A4Half" ? 8 : 9 }}>
                <Text style={{ fontWeight: 700 }}>{label}:</Text> {value}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[
          styles.header,
          { textAlign: "left", fontSize: layout === "A4Half" ? 10 : 12 }
        ]}>
          Tests Conducted
        </Text>
        <View style={styles.tableHeader}>
          <Text style={{ flex: 1, fontWeight: 700 }}>#</Text>
          <Text style={{ flex: 4, fontWeight: 700 }}>Test Name</Text>
          <Text style={{ flex: 2, textAlign: "right", fontWeight: 700 }}>Amount</Text>
        </View>
        {tests.map((test, i) => (
          <View key={i} style={styles.tableRow}>
            <Text style={{ flex: 1 }}>{i + 1}</Text>
            <Text style={{ flex: 4 }}>{test.name}</Text>
            {copyType !== "lab" && (
              <Text style={{ flex: 2, textAlign: "right" }}>
                {formatCurrency(test.price)}
              </Text>
            )}
          </View>
        ))}
      </View>

      {copyType !== "lab" && (
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={{ fontWeight: 700 }}>Subtotal:</Text>
            <Text>{formatCurrency(total)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={{ fontWeight: 700 }}>Discount:</Text>
            <Text>{invoice?.discount ?? 0}% ({formatCurrency(total * (invoice?.discount ?? 0) / 100)})</Text>
          </View>

          <View style={styles.amountBox}>
            <View style={styles.row}>
              <Text style={[styles.bold, { fontSize: layout === "A4Half" ? 9 : 10 }]}>
                Total Amount:
              </Text>
              <Text style={[styles.bold, { fontSize: layout === "A4Half" ? 9 : 10 }]}>
                {formatCurrency(invoice?.totalAmount || total)}
              </Text>
            </View>

            {invoice?.paymentStatus === "Partially Paid" && (
              <>
                <View style={styles.row}>
                  <Text>Paid Amount:</Text>
                  <Text>{formatCurrency(paid)}</Text>
                </View>
                <View style={styles.row}>
                  <Text>Due Amount:</Text>
                  <Text style={{ color: "red", fontWeight: 700 }}>
                    {formatCurrency(due)}
                  </Text>
                </View>
              </>
            )}

            {invoice?.paymentStatus === "Paid" && (
              <View style={styles.row}>
                <Text>Status:</Text>
                <Text style={{ color: "green", fontWeight: 700 }}>PAID</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {copyType === "patient" && (
        <View style={[styles.section, { marginTop: 8 }]}>
          <Text style={{ fontSize: 10, fontWeight: 700, marginBottom: 4, textAlign: "center" }}>
            Online Report Access
          </Text>

          <View style={{
            flexDirection: "row",
            alignItems: "flex-start",
            justifyContent: "center",
            border: '1.5pt solid #3b82f6',
            backgroundColor: "#f0f9ff",
            padding: 8,
            borderRadius: 4
          }}>
            {qrImageBase64 && (
              <View style={{
                backgroundColor: "#fff",
                padding: 3,
                border: "1pt solid #cbd5e1",
                borderRadius: 3,
                marginRight: 10
              }}>
                <Image
                  src={qrImageBase64}
                  style={{
                    width: layout === "A4Half" ? 55 : 65,
                    height: layout === "A4Half" ? 55 : 65,
                  }}
                />
              </View>
            )}

            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 9, marginBottom: 2, fontWeight: 700 }}>
                Login Credentials:
              </Text>
              <Text style={{ fontSize: 9, marginBottom: 1 }}>
                URL: {baseUrl}/patient-login
              </Text>
              <Text style={{ fontSize: 9, marginBottom: 1 }}>
                Login ID: {patient.patientId}
              </Text>
              <Text style={{ fontSize: 9 }}>
                Password: {accessPin}
              </Text>
              <Text style={{ fontSize: 7, marginTop: 4, fontStyle: "italic" }}>
                Scan QR or visit URL
              </Text>
            </View>
          </View>
        </View>
      )}

      <View style={{
        alignItems: "flex-end",
        marginBottom: layout === "A4Half" ? 15 : 20,
        marginTop: 4
      }}>
        <Image
          src={NurrixLogoBase64}
          style={[
            layout === "A4Half" ? { width: 35, height: 35 } : { width: 40, height: 40 }
          ]}
        />
        <Text style={{
          fontSize: layout === "A4Half" ? 7 : 8,
          color: "#666",
          marginTop: 2
        }}>
          Labflow by Nurrix
        </Text>
      </View>
    </View>
  );

  return (
    <Document>
      {layout === "A4Half" ? (
        <Page size="A4" orientation="landscape" style={styles.a4HalfPage}>
          <View style={styles.halfPageContainer}>
            <View style={styles.halfPage}>
              {renderInvoiceContent("patient")}
            </View>
            <View style={[styles.halfPage, { borderRight: "none", paddingLeft: 12 }]}>
              {renderInvoiceContent("lab")}
            </View>
          </View>
        </Page>
      ) : (
        <Page size={getPageSize()} style={styles.page}>
          {renderInvoiceContent("patient")}
        </Page>
      )}
    </Document>
  );
};

// Main Dialog Component - DARK THEME FIXED
const InvoiceDialog: React.FC<InvoiceDialogProps> = ({
  open,
  onClose,
  onBackToEdit,
  patient,
  tests,
  invoice = null,
  showCloseConfirm = true,
  closeConfirmMessage = "Invoice hasn't been printed yet."
}) => {
  const { branding } = useLabBranding();
  const { formatCurrency, formatDate } = useLabFormat();
  const [layoutDialogOpen, setLayoutDialogOpen] = useState(false);
  const [selectedLayout, setSelectedLayout] = useState<"receipt" | "A5" | "A4" | "A4Half">("A4Half");
  const [logoBase64, setLogoBase64] = useState<string | null>(null);
  const [accessPin, setAccessPin] = useState("");
  const [printed, setPrinted] = useState(false);
  const [showCloseConfirmDialog, setShowCloseConfirmDialog] = useState(false);
  const API_BASE_URL = "http://localhost:8080";
  const baseUrl = import.meta.env.VITE_FRONTEND_URL || API_BASE_URL;
  const PATIENT_PORTAL_URL = import.meta.env.VITE_PATIENT_PORTAL_URL;
  const [fontsRegistered, setFontsRegistered] = useState(false);

  const isValidContactNumber = (contact: string): boolean => {
    if (!contact || contact.trim() === '') return false;
    const trimmed = contact.trim().toUpperCase();
    const invalidValues = ['N/A', 'NULL', 'NOT AVAILABLE', 'NA', '-', '--'];
    return !invalidValues.includes(trimmed);
  };

  // ✅ USE IN COMPONENT
  const shouldShowWhatsApp = isValidContactNumber(patient.contactNumber);

  useEffect(() => {
    // ✅ Fonts register karen component mount par
    registerPDFFonts();
    setFontsRegistered(true);
  }, []);


  useEffect(() => {
    const fetchAccessPin = async () => {
      try {
        // 1️⃣ If invoice._id exists → fetch by invoice
        if (invoice?._id) {
          const res = await apiClient.get(`/patient-access/by-invoice/${invoice._id}`);
          setAccessPin(res.data.accessPin);
          return;
        }

        // 2️⃣ Else → fallback to fetch by patientId
        if (patient?.patientId) {
          const res = await apiClient.get(`/patient-access/by-patient/${patient.patientId}`);
          setAccessPin(res.data.accessPin);
        }
      } catch (error) {
        console.error("Error fetching access pin:", error);
      }
    };

    fetchAccessPin();
  }, [invoice?._id, patient?.patientId]);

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

  const handlePrint = async (layout: "receipt" | "A5" | "A4" | "A4Half") => {
    try {
      const blob = await pdf(
        <InvoicePDF
          patient={patient}
          accessPin={accessPin || ""}
          tests={tests}
          invoice={invoice}
          formatCurrency={formatCurrency}
          formatDate={formatDate}
          layout={layout}
          logoBase64={logoBase64}
          branding={branding}
        />
      ).toBlob();

      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (win) {
        win.focus();
        win.onload = () => {
          win.print();
          win.onafterprint = () => {
            win.close();
            URL.revokeObjectURL(url);
          };
        };
      }
      setPrinted(true);
    } catch (error) {
      console.error("PDF generation failed:", error);
    }
  };

  return (
    <>
      {/* Print Layout Selection Dialog - DARK THEME FIXED */}
      <Dialog open={layoutDialogOpen} onOpenChange={setLayoutDialogOpen}>
        <DialogContent className="max-w-md dark:bg-gray-900 dark:border-gray-700">
          <DialogHeader>
            <DialogTitle className="dark:text-white">Select Print Layout</DialogTitle>
          </DialogHeader>

          <RadioGroup
            value={selectedLayout}
            onValueChange={(val) => setSelectedLayout(val as any)}
          >
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="A4Half" id="r4" className="dark:border-gray-400 dark:data-[state=checked]:bg-blue-600" />
                <Label htmlFor="r4" className="font-medium dark:text-white">
                  A4 Half Landscape (Recommended)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="receipt" id="r1" className="dark:border-gray-400 dark:data-[state=checked]:bg-blue-600" />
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
            <Button variant="ghost" onClick={() => setLayoutDialogOpen(false)} className="dark:text-white dark:hover:bg-gray-800">
              Cancel
            </Button>
            <Button onClick={() => handlePrint(selectedLayout)}>
              Print Now
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Close Confirmation Dialog - DARK THEME FIXED */}
      <Dialog open={showCloseConfirmDialog} onOpenChange={setShowCloseConfirmDialog}>
        <DialogContent className="dark:bg-gray-900 dark:border-gray-700">
          <DialogHeader>
            <DialogTitle className="dark:text-white">Close Invoice?</DialogTitle>
          </DialogHeader>
          <div className="py-4 dark:text-white">
            Are you sure you want to close? <br />
            <b>Invoice hasn't been printed yet.</b>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setShowCloseConfirmDialog(false)} className="dark:text-white dark:hover:bg-gray-800">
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

      {/* Main Invoice Dialog - DARK THEME FIXED */}
      <Dialog
        open={open}
        onOpenChange={(val) => { if (!val) handleClose(); }}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto dark:bg-gray-900 dark:border-gray-700">
          <DialogHeader>
            <div className="flex items-center justify-between mb-4">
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
              <DialogTitle className="text-lg font-bold dark:text-white">
                Invoice Summary
              </DialogTitle>
              <div className="w-20"></div>
            </div>
          </DialogHeader>

          {/* Compact Patient Info - DARK THEME FIXED */}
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
          </div>

          {/* Compact Tests Table - DARK THEME FIXED */}
          <div className="mb-4">
            <h3 className="text-sm font-semibold mb-2 dark:text-white">Tests Conducted ({tests.length})</h3>
            <div className="border rounded-lg overflow-hidden dark:border-gray-600">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th className="text-left p-2 w-8 dark:text-white">#</th>
                    <th className="text-left p-2 dark:text-white">Test Name</th>
                    <th className="text-right p-2 w-20 dark:text-white">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {tests.map((test, i) => (
                    <tr key={i} className="border-t dark:border-gray-600">
                      <td className="p-2 dark:text-white">{i + 1}</td>
                      <td className="p-2 dark:text-white">{test.name}</td>
                      <td className="p-2 text-right dark:text-white">{formatCurrency(test.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Compact Totals - DARK THEME FIXED */}
          <div className="space-y-2 text-sm mb-4 p-3 bg-gray-50 rounded-lg dark:bg-gray-800">
            <div className="flex justify-between dark:text-white">
              <span>Subtotal:</span>
              <span>{formatCurrency(tests.reduce((sum, t) => sum + (t.price || 0), 0))}</span>
            </div>
            <div className="flex justify-between dark:text-white">
              <span>Discount:</span>
              <span>{invoice?.discount ?? 0}%</span>
            </div>
            <div className="flex justify-between font-semibold text-base border-t pt-2 dark:border-gray-600">
              <span className="dark:text-white">Total Amount:</span>
              <span className="text-blue-600 dark:text-blue-400">
                {formatCurrency(invoice?.totalAmount ?? tests.reduce((sum, t) => sum + (t.price || 0), 0))}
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

          {/* QR Code Section - DARK THEME FIXED */}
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
              onClick={async () => {
                const blob = await pdf(
                  <InvoicePDF
                    patient={patient}
                    accessPin={accessPin || ""}
                    tests={tests}

                    invoice={invoice}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                    layout={selectedLayout}
                    logoBase64={logoBase64}
                    branding={branding}
                  />
                ).toBlob();
                const link = document.createElement("a");
                link.href = URL.createObjectURL(blob);
                link.download = `Invoice_${patient.patientId}.pdf`;
                link.click();
              }}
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
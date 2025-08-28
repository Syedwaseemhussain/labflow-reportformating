import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { QRCodeCanvas } from "qrcode.react";
import Barcode from "react-barcode";
import { Download, Printer, Share2 } from "lucide-react";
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
import { NurisLogoBase64 } from "@/constants/NurisLogo";
import { generateBarcodeBase64, generateQRCodeBase64 } from "../utils/barcodeGenerator";
import { apiClient } from "@/lib/api";



interface InvoiceDialogProps {
  open: boolean;
  onClose: () => void;
  onBackToEdit?: () => void;   // ✅ Yahan optional prop add karo
  onSuccess?: () => void;
  patient: any;
  tests: any[];
  discount: number;
  totalAmount: number;
  invoice?: any;
}

const styles = StyleSheet.create({
  page: {
    padding: 12,
    fontSize: 10,
    fontFamily: "Helvetica",
    position: "relative",
  },
  header: { fontSize: 14, fontWeight: "bold", marginBottom: 4 },
  section: { marginBottom: 6 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottom: 1,
    paddingBottom: 2,
    marginBottom: 2,
  },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  bold: { fontWeight: 700 },
  amountBox: {
    backgroundColor: "#f0f0f0",
    padding: 4,
    marginTop: 4,
    borderRadius: 4,
  },
  footer: {
    marginTop: 12,
    fontSize: 8,
    textAlign: "center",
    color: "#666",
    borderTop: "1 solid #ccc",
    paddingTop: 4,
  },
  watermark: {
    position: "absolute",
    top: "45%",
    left: "10%",
    fontSize: 40,
    color: "red",
    opacity: 0.12,
    transform: "rotate(-20deg)",
  },
  logo: {
    height: 50,
    marginBottom: 6,
    alignSelf: "center",
  },
  watermarkLogo: {
    position: "absolute",
    right: 32,
    bottom: 45,   // Place above footer
    width: 50,    // Adjust size as needed
    opacity: 0.85,
  },
});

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
}: InvoiceDialogProps & {
  accessPin?: string;
  formatCurrency: (amount: number) => string;
  formatDate: (date: Date | string) => string;
  layout: "A5" | "receipt";
  logoBase64?: string | null;
}) => {
  const { branding } = useLabBranding();
  const total = tests.reduce((sum, t) => sum + (t.price || 0), 0);
  const paid = invoice?.paidAmount || 0;
  const due = Math.max((invoice?.totalAmount || 0) - paid, 0);
  const pageSize = layout === "A5" ? "A5" : { width: 226.77, height: 600 };

  const API_BASE_URL = " http://localhost:8080";
  const baseUrl = import.meta.env.VITE_FRONTEND_URL || API_BASE_URL;

  // Link Print
  const accessLink = `${baseUrl}/patient-login`;


  // ✅ QR code for secure access
  const qrString = `${baseUrl}/patient-login?patientId=${patient.patientId}&pin=${accessPin}`;
  const qrImageBase64 = generateQRCodeBase64(qrString);

  return (
    <Document>
      <Page size={pageSize} style={styles.page}>
        {invoice?.paymentStatus !== "Paid" && (
          <Text style={styles.watermark}>
            {invoice?.paymentStatus === "Partially Paid" ? "PARTIALLY PAID" : "UNPAID"}
          </Text>
        )}

        {/* Lab Branding */}
        <View
          style={[
            styles.section,
            layout === "A5" && { alignItems: "center", textAlign: "center" },
          ]}
        >
          {branding?.logoUrl && (
            <Image src={branding.logoUrl} style={[styles.logo, { alignSelf: "center" }]} />
          )}
          {branding?.name && (
            <Text style={{ fontSize: 14, fontWeight: 700 }}>{branding.name}</Text>
          )}
          {branding?.tagline && (
            <Text style={{ fontStyle: "italic", color: "#555" }}>{branding.tagline}</Text>
          )}
          {branding?.address && <Text>{branding.address}</Text>}
          {branding?.contact && <Text>{"Contact: " + branding.contact}</Text>}
        </View>

        {/* Patient Info */}
        <View style={styles.section}>
          <Text style={styles.header}>Client Info</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {[
              ["ID", patient.patientId],
              ["Name", patient.fullName],
              ["Age", patient.age],
              ["Gender", patient.gender],
              ["Contact", patient.contactNumber],
              ["Visit", formatDate(invoice?.createdAt)],
            ].map(([label, value], idx) => (
              <View key={idx} style={{ width: "50%", marginBottom: 2 }}>
                <Text>{label}: {value}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Tests Table */}
        <View style={styles.section}>
          <Text style={styles.header}>Tests</Text>
          <View style={styles.tableHeader}>
            <Text style={{ flex: 1 }}>#</Text>
            <Text style={{ flex: 3 }}>Test</Text>
            <Text style={{ flex: 2, textAlign: "right" }}>Price</Text>
          </View>
          {tests.map((test, i) => (
            <View key={i} style={styles.tableRow}>
              <Text style={{ flex: 1 }}>{i + 1}</Text>
              <Text style={{ flex: 3 }}>{test.name}</Text>
              <Text style={{ flex: 2, textAlign: "right" }}>{formatCurrency(test.price)}</Text>
            </View>
          ))}
        </View>

        {/* Totals Section */}
        <View style={styles.section}>
          <View style={styles.row}>
            <Text>Total:</Text>
            <Text>{formatCurrency(total)}</Text>
          </View>
          <View style={styles.row}>
            <Text>Discount:</Text>
            <Text>{discount}%</Text>
          </View>
          <View style={styles.amountBox}>
            <View style={styles.row}>
              <Text style={styles.bold}>Amount Payable:</Text>
              <Text style={styles.bold}>{formatCurrency(totalAmount)}</Text>
            </View>
            {invoice?.paymentStatus === "Partially Paid" && (
              <>
                <View style={styles.row}>
                  <Text>Paid:</Text>
                  <Text>{formatCurrency(paid)}</Text>
                </View>
                <View style={styles.row}>
                  <Text>Due:</Text>
                  <Text>{formatCurrency(due)}</Text>
                </View>
              </>
            )}
          </View>
        </View>


        <Text style={{ fontSize: 9, marginTop: 4 }}>
          Login ID: {patient.patientId}
        </Text>
        <Text style={{ fontSize: 9 }}>
          Password: {accessPin}
        </Text>
        <Text style={{ fontSize: 9 }}>
          Login Link: {accessLink}
        </Text>



// Instead of absolute, use a fixed footer block:

        {/* ✅ QR Barcode */}
        {qrImageBase64 && (
          <View style={{ alignItems: "center", marginTop: 10 }}>
            <Image src={qrImageBase64} style={{ width: 100, height: 100 }} />
            <Text style={{ fontSize: 9, textAlign: "center", marginTop: 4 }}>
              Scan to view secure report
            </Text>
          </View>
        )}

        {/* Watermark Logo */}
        <View
          style={{
            position: "absolute",
            bottom: 6,
            right: 22,
            width: 45,
            opacity: 0.85,
          }}
        >
          <Image src={NurisLogoBase64} style={{ width: 45 }} />
        </View>


      </Page>
    </Document>
  );
};


const InvoiceDialog: React.FC<InvoiceDialogProps> = ({
  open,
  onClose,
  onBackToEdit,
  patient,
  tests,
  discount,
  totalAmount,
  invoice = null,
}) => {
  const paid = invoice?.paidAmount || 0;
  const due = Math.max(totalAmount - paid, 0);
  const { branding } = useLabBranding();
  const { formatCurrency, formatDate } = useLabFormat();
  const [layoutDialogOpen, setLayoutDialogOpen] = useState(false);
  const [selectedLayout, setSelectedLayout] = useState<"A5" | "receipt">("receipt");
  const [logoBase64, setLogoBase64] = useState<string | null>(null);

  const [accessPin, setAccessPin] = useState("");
  const API_BASE_URL = "http://localhost:8080";
  const baseUrl = import.meta.env.VITE_FRONTEND_URL || API_BASE_URL;

  //  Track whether invoice has been printed
  const [printed, setPrinted] = useState(false);

  //  Control confirmation dialog visibility
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  // 👇 This replaces onClose, will handle confirmation logic
  const handleClose = () => {
    if (!printed) {
      setShowCloseConfirm(true); // Show confirmation dialog
    } else {
      onClose();
    }
  };


  useEffect(() => {
    const fetchAccessPin = async () => {
      if (!invoice?._id) return;
      try {
        const res = await apiClient.get(`/patient-access/by-invoice/${invoice._id}`);
        setAccessPin(res.data.accessPin);
      } catch (err) {
        console.error("Error fetching access pin", err);
      }
    };

    fetchAccessPin();
  }, [invoice?._id]);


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

  const handleWhatsAppShare = () => {
    // Pakistani mobile number format: 03XX..., WhatsApp requires 92...
    const number = patient.contactNumber
      ?.replace(/^\+?92/, "92")   // If already 92
      ?.replace(/^0/, "92");      // 03xx... → 923xx...

    // Message template
    const message = encodeURIComponent(
      `Assalam o Alaikum Dear ${patient.fullName},
      \n ${branding?.name || "Lab"} visit krany ka shukriya
      \nAap ka test successfully register ho chuka hai (${branding?.name || "Lab"}).
      \nAap apni report download ya dekh sakte hain:
      \n🔗 Patient Portal: https://labflow.com/patient-login\nLogin ID: ${patient.patientId}\nPIN: ${accessPin}
      \nAap Invoice par diye gaye QR code ko scan kar ke bhi report access kar sakte hain.`
    );

    // WhatsApp Click-to-Chat link
    window.open(`https://wa.me/${number}?text=${message}`, "_blank");
  };


  return (
    <>
      {/* ✅ Print Layout Selection Dialog */}
      <Dialog open={layoutDialogOpen} onOpenChange={setLayoutDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Select Print Layout</DialogTitle>
          </DialogHeader>

          <RadioGroup
            defaultValue="receipt"
            onValueChange={(val) =>
              setSelectedLayout(val === "A5" ? "A5" : "receipt")
            }
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="receipt" id="r1" />
              <Label htmlFor="r1">80mm Receipt</Label>
            </div>
            <div className="flex items-center space-x-2 mt-2">
              <RadioGroupItem value="A5" id="r2" />
              <Label htmlFor="r2">A5 Layout</Label>
            </div>
          </RadioGroup>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="ghost" onClick={() => setLayoutDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={async () => {
                setLayoutDialogOpen(false);
                const blob = await pdf(
                  <InvoicePDF
                    patient={patient}
                    accessPin={accessPin || ""}
                    tests={tests}
                    discount={discount}
                    totalAmount={totalAmount}
                    invoice={invoice}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                    layout={selectedLayout}
                  />
                ).toBlob();
                const url = URL.createObjectURL(blob);
                const win = window.open(url, "_blank");
                if (win) {
                  win.focus();
                  win.onload = () => win.print();
                }
                setPrinted(true); // ✅ Mark as printed
              }}
            >
              Continue to Print
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* 👇 Confirmation Dialog before closing */}
      <Dialog open={showCloseConfirm} onOpenChange={setShowCloseConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close Invoice?</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            Are you sure you want to close? <br />
            <b>Invoice hasn't been printed yet.</b>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setShowCloseConfirm(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => {
                setShowCloseConfirm(false);
                onClose();
              }}
            >
              Yes, Close Anyway
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ✅ Main Dialog */}
      <Dialog open={open} onOpenChange={(val) => { if (!val) handleClose(); }}>
        <DialogContent className="max-w-3xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mb-6 px-3 py-2 flex items-center gap-2 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-black transition-all font-medium shadow-none border border-gray-200"

                onClick={() => onBackToEdit?.()}
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back to Edit</span>
              </Button>
            </div>
            <DialogTitle className="text-center font-bold text-2xl">Invoice Summary</DialogTitle>
          </DialogHeader>

          {/* Patient Info */}
          <div className="grid grid-cols-2 gap-4 text-sm mb-4">
            <p><strong>Invoice #:</strong> {invoice?.invoiceNumber}</p>
            <p><strong>Date:</strong> {formatDate(invoice?.createdAt)}</p>
            <p><strong>Patient ID:</strong> {patient.patientId}</p>
            <p><strong>Name:</strong> {patient.fullName}</p>
            <p><strong>Age:</strong> {patient.age}</p>
            <p><strong>Gender:</strong> {patient.gender}</p>
            <p><strong>Contact:</strong> {patient.contactNumber}</p>
          </div>

          {/* Tests */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#</TableHead>
                <TableHead>Test Name</TableHead>
                <TableHead className="text-right">Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tests.map((test, i) => (
                <TableRow key={i}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{test.name}</TableCell>
                  <TableCell className="text-right">{formatCurrency(test.price)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Totals */}
          <div className="mt-6 space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Total:</span>
              <span>{formatCurrency(tests.reduce((sum, t) => sum + (t.price || 0), 0))}</span>
            </div>
            <div className="flex justify-between">
              <span>Discount:</span>
              <span>{discount}%</span>
            </div>
            <div className="flex justify-between font-semibold border-t pt-2">
              <span>Amount Payable:</span>
              <span>{formatCurrency(totalAmount)}</span>
            </div>
            {invoice?.paymentStatus === "Partially Paid" && (
              <>
                <div className="flex justify-between">
                  <span>Paid Amount:</span>
                  <span>{formatCurrency(paid)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Due Amount:</span>
                  <span>{formatCurrency(due)}</span>
                </div>
              </>
            )}
          </div>

          {/* Watermark */}
          {invoice?.paymentStatus !== "Paid" && (
            <div className="w-full text-center py-4 relative">
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[-15deg] opacity-20 text-[36px] font-extrabold tracking-widest text-red-600 select-none pointer-events-none">
                {invoice?.paymentStatus === "Partially Paid" ? "PARTIALLY PAID" : "UNPAID"}
              </div>
            </div>
          )}

          {/* QR + Barcode */}
          <div className="flex justify-between pt-4">
            <div>
              <p className="font-medium">QR Code</p>
              <QRCodeCanvas value={`${baseUrl}/patient-login?patientId=${patient.patientId}&pin=${accessPin}`} size={80} />
            </div>
            { /* <div>
             <p className="font-medium">Barcode</p>
              <Barcode value={patient.patientId} height={50} width={1.5} displayValue={false} />
            </div>*/}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-6">
            <Button variant="ghost" onClick={() => setLayoutDialogOpen(true)}>
              <Printer className="w-4 h-4 mr-2" /> Print
            </Button>

            <Button
              variant="ghost"
              onClick={async () => {
                const blob = await pdf(
                  <InvoicePDF
                    patient={patient}
                    accessPin={accessPin || ""}
                    tests={tests}
                    discount={discount}
                    totalAmount={totalAmount}
                    invoice={invoice}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                    layout="A5"
                    logoBase64={logoBase64}
                  />
                ).toBlob();
                const link = document.createElement("a");
                link.href = URL.createObjectURL(blob);
                link.download = `Invoice_${patient.patientId}.pdf`;
                link.click();
              }}
            >
              <Download className="w-4 h-4 mr-2" /> Download
            </Button>

            <Button
              variant="ghost"
              onClick={async () => {
                const blob = await pdf(
                  <InvoicePDF
                    patient={patient}
                    accessPin={accessPin || ""}
                    tests={tests}
                    discount={discount}
                    totalAmount={totalAmount}
                    invoice={invoice}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                    layout="A5"
                    logoBase64={logoBase64}
                  />
                ).toBlob();
                const file = new File([blob], `Invoice_${patient.patientId}.pdf`, {
                  type: "application/pdf",
                });
                if ((navigator as any).canShare?.({ files: [file] })) {
                  await (navigator as any).share({
                    files: [file],
                    title: "Lab Invoice",
                    text: `Invoice for ${patient.fullName}`,
                  });
                } else {
                  alert("Sharing not supported.");
                }
              }}
            >
              <Share2 className="w-4 h-4 mr-2" /> Share
            </Button>

            <Button onClick={handleWhatsAppShare}>
              Share via WhatsApp
            </Button>

          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default InvoiceDialog;

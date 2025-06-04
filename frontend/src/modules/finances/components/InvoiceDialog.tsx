import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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

interface InvoiceDialogProps {
  open: boolean;
  onClose: () => void;
  patient: any;
  tests: any[];
  discount: number;
  totalAmount: number;
  invoice?: any;
}

const styles = StyleSheet.create({
  page: { padding: 24, fontSize: 12, fontFamily: "Helvetica" },
  section: { marginBottom: 10 },
  header: { fontSize: 16, marginBottom: 8, fontWeight: 700 },
  row: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottom: 1,
    paddingBottom: 4,
    marginBottom: 4,
  },logo: {
        width: 50,
        height: 50,
        marginBottom: 6,
      },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  bold: { fontWeight: 700 },
  watermark: {
    position: "absolute",
    top: "45%",
    left: "15%",
    fontSize: 48,
    color: "red",
    opacity: 0.15,
    transform: "rotate(-20deg)",
  },footer: {
        position: "absolute",
        bottom: 20,
        left: 30,
        right: 30,
        textAlign: "center",
        fontSize: 10,
        color: "#666",
        borderTop: "1 solid #ccc",
        paddingTop: 4,
      },

});

const InvoicePDF = ({
  patient,
  tests,
  discount,
  totalAmount,
  invoice,
  formatCurrency,
  formatDate,
  branding,
}: InvoiceDialogProps & {
  formatCurrency: (amount: number) => string;
  formatDate: (date: Date | string) => string;
  branding?: any;
}) => {
  const total = tests.reduce((sum, t) => sum + (t.price || 0), 0);
  const paid = invoice?.paidAmount || 0;
  const due = Math.max((invoice?.totalAmount || 0) - paid, 0);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {invoice?.paymentStatus !== "Paid" && (
          <Text style={styles.watermark}>
            {invoice?.paymentStatus === "Partially Paid" ? "PARTIALLY PAID" : "UNPAID"}
          </Text>
        )}

        {/* ✅ Header */}
        <View style={styles.section}>
          {branding?.logoUrl && <Image src={branding.logoUrl} style={styles.logo} />}
          {branding?.name && <Text>{branding.name}</Text>}
          {branding?.tagline && <Text>{branding.tagline}</Text>}
          {branding?.address && <Text>{branding.address}</Text>}
          {branding?.contact && <Text>{"Contact: " + branding.contact}</Text>}
        </View>

        {/* ✅ Patient Info */}
        <View style={styles.section}>
          <Text style={styles.header}>Client Details</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            <View style={{ width: "30%" }}>
              <Text>{"Client ID: " + patient.patientId}</Text>
            </View>
            <View style={{ width: "30%" }}>
              <Text>{"Name: " + patient.fullName}</Text>
            </View>
            <View style={{ width: "30%" }}>
              <Text>{"Age: " + patient.age}</Text>
            </View>
            <View style={{ width: "30%" }}>
              <Text>{"Gender: " + patient.gender}</Text>
            </View>
            <View style={{ width: "30%" }}>
              <Text>{"Contact: " + patient.contactNumber}</Text>
            </View>
            <View style={{ width: "30%" }}>
              <Text>{"Visit Date: " + (formatDate(invoice?.createdAt) || "-")}</Text>
            </View>
          </View>
        </View>

        {/* ✅ Tests Table */}
        <View style={styles.section}>
          <Text style={styles.header}>Tests</Text>
          <View style={styles.tableHeader}>
            <Text style={{ flex: 1 }}>#</Text>
            <Text style={{ flex: 3 }}>Test Name</Text>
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

        {/* ✅ Summary */}
        <View style={styles.section}>
          <View style={styles.row}>
            <Text>Total:</Text>
            <Text>{formatCurrency(total)}</Text>
          </View>
          <View style={styles.row}>
            <Text>Discount:</Text>
            <Text>{discount}%</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.bold}>Amount Payable:</Text>
            <Text style={styles.bold}>{formatCurrency(totalAmount)}</Text>
          </View>
          {invoice?.paymentStatus === "Partially Paid" && (
            <>
              <View style={styles.row}>
                <Text>Paid Amount:</Text>
                <Text>{formatCurrency(paid)}</Text>
              </View>
              <View style={styles.row}>
                <Text>Due Amount:</Text>
                <Text>{formatCurrency(due)}</Text>
              </View>
            </>
          )}
        </View>

        {/* ✅ Footer */}
        {branding?.poweredBy && (
          <View style={styles.footer}>
            <Text>{branding.poweredBy}</Text>
          </View>
        )}
      </Page>
    </Document>
  );
};


const InvoiceDialog: React.FC<InvoiceDialogProps> = ({
  open,
  onClose,
  patient,
  tests,
  discount,
  totalAmount,
  invoice = null,
}) => {
  const paid = invoice?.paidAmount || 0;
  const due = Math.max(totalAmount - paid, 0);
  const { formatCurrency, formatDate } = useLabFormat();
  const { branding } = useLabBranding();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl overflow-y-auto max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Invoice Summary</DialogTitle>
        </DialogHeader>

        {/* ✅ Patient Info */}
        <div className="grid grid-cols-2 gap-4 text-sm mb-4">
          <p>
            <strong>Invoice #:</strong> {invoice?.invoiceNumber}
          </p>
          <p>
            <strong>Date:</strong> {formatDate(invoice?.createdAt)}
          </p>
          <p>
            <strong>Patient ID:</strong> {patient.patientId}
          </p>
          <p>
            <strong>Name:</strong> {patient.fullName}
          </p>
          <p>
            <strong>Age:</strong> {patient.age}
          </p>
          <p>
            <strong>Gender:</strong> {patient.gender}
          </p>
          <p>
            <strong>Contact:</strong> {patient.contactNumber}
          </p>
        </div>

        {/* ✅ Tests Table */}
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
                <TableCell className="text-right">
                  {formatCurrency(test.price)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* ✅ Totals */}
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

        {/* ✅ Watermark */}
        {invoice?.paymentStatus !== "Paid" && (
          <div className="w-full text-center py-4 relative">
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rotate-[-15deg] opacity-20 text-[36px] font-extrabold tracking-widest text-red-600 select-none pointer-events-none">
              {invoice?.paymentStatus === "Partially Paid" ? "PARTIALLY PAID" : "UNPAID"}
            </div>
          </div>
        )}

        {/* ✅ QR + Barcode */}
        <div className="flex justify-between pt-4">
          <div>
            <p className="font-medium">QR Code</p>
            <QRCodeCanvas
              value={`ID:${patient.patientId}, Total:${totalAmount}`}
              size={80}
            />
          </div>
          <div>
            <p className="font-medium">Barcode</p>
            <Barcode
              value={patient.patientId}
              height={50}
              width={1.5}
              displayValue={false}
            />
          </div>
        </div>

        {/* ✅ Actions */}
        <div className="flex justify-end gap-3 pt-6">
          <Button
            variant="ghost"
            onClick={async () => {
              const blob = await pdf(
                <InvoicePDF
                  patient={patient}
                  tests={tests}
                  discount={discount}
                  totalAmount={totalAmount}
                  invoice={invoice}
                  formatCurrency={formatCurrency}
                  formatDate={formatDate}
                  branding={branding}
                />
              ).toBlob();
              const url = URL.createObjectURL(blob);
              const printWindow = window.open(url, "_blank");

              if (printWindow) {
                printWindow.focus();
                printWindow.onload = () => {
                  printWindow.print();
                };
              } else {
                alert("Popup blocked! Please allow popups for this site.");
              }


            }}
          >
            <Printer className="w-4 h-4 mr-2" /> Print
          </Button>

          <Button
            variant="ghost"
            onClick={async () => {
              const blob = await pdf(
                <InvoicePDF
                  patient={patient}
                  tests={tests}
                  discount={discount}
                  totalAmount={totalAmount}
                  invoice={invoice}
                  formatCurrency={formatCurrency}
                  formatDate={formatDate}
                  branding={branding}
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
                  tests={tests}
                  discount={discount}
                  totalAmount={totalAmount}
                  invoice={invoice}
                  formatCurrency={formatCurrency}
                  formatDate={formatDate}
                  branding={branding}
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
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default InvoiceDialog;

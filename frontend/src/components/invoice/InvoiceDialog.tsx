import React, { useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
import { pdf, Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { useEffect } from "react";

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
  row: { display: "flex", flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  tableHeader: { flexDirection: "row", borderBottom: 1, paddingBottom: 4, marginBottom: 4 },
  tableRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2 },
  bold: { fontWeight: 700 },
});

const InvoicePDF = ({ patient, tests, discount, totalAmount }: InvoiceDialogProps) => {
  const total = tests.reduce((sum, t) => sum + (t.price || 0), 0);
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.header}>Client Details</Text>
          <View style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}>
            <View style={{ width: "30%" }}>
              <Text>Client ID: {patient.patientId}</Text>
            </View>
            <View style={{ width: "30%" }}>
              <Text>Name: {patient.fullName}</Text>
            </View>
            <View style={{ width: "30%" }}>
              <Text>Age: {patient.age}</Text>
            </View>
            <View style={{ width: "30%" }}>
              <Text>Gender: {patient.gender}</Text>
            </View>
            <View style={{ width: "30%" }}>
              <Text>Contact: {patient.contactNumber}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.header}>Tests</Text>
          <View style={styles.tableHeader}>
            <Text style={{ flex: 1 }}>#</Text>
            <Text style={{ flex: 3 }}>Test Name</Text>
            <Text style={{ flex: 2, textAlign: "right" }}>Price (Rs.)</Text>
          </View>
          {tests.map((test, i) => (
            <View key={i} style={styles.tableRow}>
              <Text style={{ flex: 1 }}>{i + 1}</Text>
              <Text style={{ flex: 3 }}>{test.name}</Text>
              <Text style={{ flex: 2, textAlign: "right" }}>{test.price}</Text>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <View style={styles.row}>
            <Text>Total:</Text>
            <Text>Rs. {total}</Text>
          </View>
          <View style={styles.row}>
            <Text>Discount:</Text>
            <Text>{discount}%</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.bold}>Amount Payable:</Text>
            <Text style={styles.bold}>Rs. {totalAmount}</Text>
          </View>
        </View>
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
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (invoice) {
      const triggerAutoExport = async () => {
        const blob = await pdf(
          <InvoicePDF
            patient={patient}
            tests={tests}
            discount={discount}
            totalAmount={totalAmount}
            open={false}
            onClose={() => {}}
          />
        ).toBlob();

        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `Invoice_${invoice.invoiceNumber}.pdf`;
        link.click();
      };

      triggerAutoExport();
    }
  }, [invoice]);

  const handlePrint = async () => {
    const blob = await pdf(
      <InvoicePDF
        patient={patient}
        tests={tests}
        discount={discount}
        totalAmount={totalAmount}
        open={false}
        onClose={() => {}}
      />
    ).toBlob();
    const url = URL.createObjectURL(blob);
    const iframe = document.createElement("iframe");
    iframe.style.display = "none";
    iframe.src = url;
    document.body.appendChild(iframe);
    iframe.contentWindow?.print();
  };

  const handleDownload = async () => {
    const blob = await pdf(
      <InvoicePDF
        patient={patient}
        tests={tests}
        discount={discount}
        totalAmount={totalAmount}
        open={false}
        onClose={() => {}}
      />
    ).toBlob();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Invoice_${patient.patientId}.pdf`;
    link.click();
  };

  const handleShare = async () => {
    const blob = await pdf(
      <InvoicePDF
        patient={patient}
        tests={tests}
        discount={discount}
        totalAmount={totalAmount}
        open={false}
        onClose={() => {}}
      />
    ).toBlob();
    const file = new File([blob], `Invoice_${patient.patientId}.pdf`, { type: "application/pdf" });

    if ((navigator as any).canShare && (navigator as any).canShare({ files: [file] })) {
      await (navigator as any).share({
        files: [file],
        title: "Lab Invoice",
        text: `Invoice for ${patient.fullName}`,
      });
    } else {
      alert("Sharing not supported on this device/browser.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl overflow-y-auto max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Invoice Summary</DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 text-sm mb-4">
          <p><strong>Invoice #:</strong> {invoice?.invoiceNumber}</p>
          <p><strong>Date:</strong> {new Date(invoice?.createdAt).toLocaleDateString()}</p>
          <p><strong>Patient ID:</strong> {patient.patientId}</p>
          <p><strong>Name:</strong> {patient.fullName}</p>
          <p><strong>Age:</strong> {patient.age}</p>
          <p><strong>Gender:</strong> {patient.gender}</p>
          <p><strong>Contact:</strong> {patient.contactNumber}</p>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Test Name</TableHead>
              <TableHead className="text-right">Price (Rs.)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tests.map((test, index) => (
              <TableRow key={index}>
                <TableCell>{index + 1}</TableCell>
                <TableCell>{test.name}</TableCell>
                <TableCell className="text-right">{test.price || 0}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <div className="mt-6 space-y-2 text-sm">
          <div className="flex justify-between">
            <span>Total:</span>
            <span>Rs. {tests.reduce((sum, t) => sum + (t.price || 0), 0)}</span>
          </div>
          <div className="flex justify-between">
            <span>Discount:</span>
            <span>{discount}%</span>
          </div>
          <div className="flex justify-between font-semibold border-t pt-2">
            <span>Amount Payable:</span>
            <span>Rs. {totalAmount}</span>
          </div>
        </div>

        <div className="flex justify-between pt-4">
          <div>
            <p className="font-medium">QR Code</p>
            <QRCodeCanvas value={`ID:${patient.patientId}, Total:${totalAmount}`} size={80} />
          </div>
          <div>
            <p className="font-medium">Barcode</p>
            <Barcode value={patient.patientId} height={50} width={1.5} displayValue={false} />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6">
          <Button variant="ghost" onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-2" /> Print
          </Button>
          <Button variant="ghost" onClick={handleDownload}>
            <Download className="w-4 h-4 mr-2" /> Download
          </Button>
          <Button variant="ghost" onClick={handleShare}>
            <Share2 className="w-4 h-4 mr-2" /> Share
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default InvoiceDialog;

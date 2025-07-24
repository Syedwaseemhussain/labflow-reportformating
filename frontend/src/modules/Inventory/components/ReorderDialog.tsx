import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Download, Printer, Share2 } from "lucide-react";
import { pdf, Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import { fetchReorderSuggestions } from "@/modules/Inventory/api/stock";
import { useLabBranding } from "@/hooks/useLabBranding"; // <-- make sure you have this

const styles = StyleSheet.create({
  page: { padding: 16, fontSize: 11, fontFamily: "Helvetica" },
  header: { fontSize: 18, marginBottom: 12, textAlign: "center", fontWeight: 700 },
  logo: { height: 48, marginBottom: 6, alignSelf: "center" },
  labName: { fontSize: 14, fontWeight: 700, marginBottom: 2, textAlign: "center" },
  date: { fontSize: 10, color: "#888", marginBottom: 8, textAlign: "center" },
  table: { marginTop: 12 },
  row: { flexDirection: "row", borderBottom: "1 solid #eee", padding: 2 },
  cell: { flex: 1, textAlign: "left", padding: 2 },
  cellNum: { width: 28, textAlign: "center" },
  th: { fontWeight: 700, backgroundColor: "#eee" },
});

const ReorderSheetPDF = ({ suggestions, quantities, branding }) => (
  <Document>
    <Page size="A5" style={styles.page}>
      {/* Header Row */}
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
        {branding?.logoUrl && (
          <Image src={branding.logoUrl} style={{ width: 42, height: 42, marginRight: 8 }} />
        )}
        <View style={{ flex: 1 }}>
          {branding?.name && (
            <Text
              style={{
                fontSize: 19,
                fontWeight: 800,
                textAlign: "center",
                letterSpacing: 1,
                marginLeft: branding?.logoUrl ? -40 : 0, // Nudge left if logo present
              }}
            >
              {branding.name}
            </Text>
          )}
        </View>
      </View>

      {/* Title */}
      <Text style={{ fontSize: 15, fontWeight: 700, textAlign: "center", marginBottom: 2, letterSpacing: 1 }}>
        Stock Order
      </Text>
      <Text style={{ fontSize: 10, color: "#888", textAlign: "center", marginBottom: 8 }}>
        Date of Order: {new Date().toLocaleDateString()}
      </Text>

      {/* Table */}
      <View style={styles.table}>
        <View style={[styles.row, styles.th]}>
          <Text style={styles.cellNum}>#</Text>
          <Text style={[styles.cell, { flex: 2 }]}>Item</Text>
          <Text style={styles.cell}>Order Qty</Text>
          <Text style={styles.cell}>Unit</Text>
        </View>
        {suggestions.map((item, i) => (
          <View key={item.id} style={styles.row}>
            <Text style={styles.cellNum}>{i + 1}</Text>
            <Text style={[styles.cell, { flex: 2 }]}>{item.name}</Text>
            <Text style={styles.cell}>{quantities[item.id]?.value || ""}</Text>
            <Text style={styles.cell}>{quantities[item.id]?.unit || item.unit || "pieces"}</Text>
          </View>
        ))}
      </View>
    </Page>
  </Document>
);


interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ReorderDialog({ open, onOpenChange }: Props) {
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [quantities, setQuantities] = useState<Record<string, { value: number; unit: string }>>({});
  const [loading, setLoading] = useState(false);
  const { branding } = useLabBranding(); // <-- Lab info for PDF

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetchReorderSuggestions().then((data) => {
      setSuggestions(data);
      const defaults: Record<string, { value: number; unit: string }> = {};
      data.forEach((item) => {
        defaults[item.id] = { value: item.reorderQuantity || 1, unit: item.unit || "pieces" };
      });
      setQuantities(defaults);
    }).finally(() => setLoading(false));
  }, [open]);

  const handleQtyChange = (itemId: string, value: string) => {
    setQuantities((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], value: Math.max(parseInt(value) || 1, 1) }
    }));
  };

  const handleUnitChange = (itemId: string, unit: string) => {
    setQuantities((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], unit }
    }));
  };

  // PDF download
  const handleDownloadPDF = async () => {
    const blob = await pdf(
      <ReorderSheetPDF suggestions={suggestions} quantities={quantities} branding={branding} />
    ).toBlob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reorder-sheet-${new Date().toISOString().slice(0,10)}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // PDF print (open in new tab)
  const handlePrintPDF = async () => {
    const blob = await pdf(
      <ReorderSheetPDF suggestions={suggestions} quantities={quantities} branding={branding} />
    ).toBlob();
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank");
    if (win) win.onload = () => win.print();
  };

  // PDF share (if supported)
  const handleSharePDF = async () => {
    const blob = await pdf(
      <ReorderSheetPDF suggestions={suggestions} quantities={quantities} branding={branding} />
    ).toBlob();
    const file = new File([blob], `reorder-sheet-${new Date().toISOString().slice(0,10)}.pdf`, { type: "application/pdf" });
    if ((navigator as any).canShare?.({ files: [file] })) {
      await (navigator as any).share({ files: [file], title: "Reorder Sheet", text: "Lab Inventory Reorder Sheet" });
    } else {
      alert("Sharing not supported on this device.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Reorder Suggestions</DialogTitle>
        </DialogHeader>
        {loading ? (
          <div className="text-center py-8">Loading suggestions...</div>
        ) : suggestions.length === 0 ? (
          <div className="text-muted-foreground text-center py-8">
            All stocks are healthy. No items require reorder.
          </div>
        ) : (
          <>
            <form
              onSubmit={e => { e.preventDefault(); handleDownloadPDF(); }}
              className="space-y-4"
            >
              {suggestions.map((item) => {
                // Allow custom units per item, fallback to "pieces"
                const units = Array.from(
                  new Set([
                    item.unit && item.unit.toLowerCase() !== "pieces" ? item.unit : null,
                    "pieces"
                  ].filter(Boolean))
                );
                return (
                  <div key={item.id} className="flex items-center justify-between gap-4 border rounded-md p-3">
                    <div className="flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Current: {item.displayQuantity || `${item.totalQuantity} ${item.unit || "pieces"}`} /{" "}
                        Threshold: {item.displayThreshold || `${item.lowStockThreshold} ${item.unit || "pieces"}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        min={1}
                        value={quantities[item.id]?.value || ""}
                        onChange={(e) => handleQtyChange(item.id, e.target.value)}
                        className="w-16"
                        placeholder="Qty"
                      />
                      <div className="flex gap-1">
                        {units.map((u) => (
                          <label key={u} className="flex items-center gap-1 text-xs">
                            <input
                              type="radio"
                              name={`unit-${item.id}`}
                              checked={quantities[item.id]?.unit === u}
                              onChange={() => handleUnitChange(item.id, u)}
                            />
                            {u}
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="flex justify-end gap-2 pt-6">
                <Button type="button" variant="outline" onClick={handleDownloadPDF} className="flex items-center gap-1">
                  <Download size={18} /> <span className="hidden sm:inline">Download</span>
                </Button>
                <Button type="button" variant="outline" onClick={handlePrintPDF} className="flex items-center gap-1">
                  <Printer size={18} /> <span className="hidden sm:inline">Print</span>
                </Button>
                <Button type="button" variant="outline" onClick={handleSharePDF} className="flex items-center gap-1">
                  <Share2 size={18} /> <span className="hidden sm:inline">Share</span>
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

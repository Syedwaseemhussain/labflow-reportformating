import React, { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Edit, Search, ChevronDown, ChevronRight } from "lucide-react";
import { format, parseISO } from "date-fns";
import { CorrectionDialog } from "@inventory/components/CorrectionDialog";
import { useLabFormat } from "@/hooks/useLabFormat";
import { toast } from "@/components/ui/use-toast";

export default function IssuedStockTable({
  issuedStocks = [],
  loading = false,
  error = null,
  onCorrection, // optional, handle correction externally if needed
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [openCorrection, setOpenCorrection] = useState(null);
  const [showCorrectionDialog, setShowCorrectionDialog] = useState(false);
  const [correctionRecord, setCorrectionRecord] = useState(null);
  const { formatDate } = useLabFormat();

  // Prepare table rows
  const rows = Array.isArray(issuedStocks)
    ? issuedStocks.map((rec) => ({
        id: rec._id,
        itemName: rec.itemId?.name || rec.itemName || "—",
        batchNumber: rec.batchId?.batchNumber || rec.batchNumber || "—",
        size: rec.size,
        quantity: rec.quantity,
        unit: rec.unit,
        issuedTo: rec.issuedTo,
        issuedDate: rec.issueDate,
        expiryDate: rec.expiryDate,
        remarks: rec.remarks,
        corrections: rec.corrections || [],
      }))
    : [];

  // Search filter
  const filtered = rows.filter((iss) =>
    (iss.itemName ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (iss.batchNumber ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (iss.issuedTo ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (iss.remarks ?? "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Open correction dialog for row
  const handleOpenCorrection = (issuedRecord) => {
    setCorrectionRecord(issuedRecord);
    setShowCorrectionDialog(true);
  };

  // Submit correction (calls parent handler if provided)
  const handleSubmitCorrection = async (correctionData) => {
    if (onCorrection) {
      await onCorrection(correctionRecord, correctionData);
      setShowCorrectionDialog(false);
      setCorrectionRecord(null);
    } else {
      toast({
        title: "Error",
        description: "Correction handler not implemented!",
        variant: "destructive",
      });
    }
  };

  if (loading) return <div>Loading...</div>;
  if (error) return <div className="text-destructive">{error}</div>;

  if (!rows.length) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16">
          <div className="text-center">
            <h3 className="text-lg font-semibold mb-2">No Issued Stock</h3>
            <p className="text-muted-foreground mb-4">
              No stock has been issued yet. Issue from the Stock tab.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Issued Stock Log</CardTitle>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row mt-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by item, batch, issued to, or remarks..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item Name</TableHead>
                <TableHead>Batch #</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Issued To</TableHead>
                <TableHead>Issued Date</TableHead>
                <TableHead>Expiry Date</TableHead>
                <TableHead>Remarks</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((iss) => (
                <React.Fragment key={iss.id}>
                  <TableRow>
                    <TableCell>{iss.itemName}</TableCell>
                    <TableCell>{iss.batchNumber}</TableCell>
                    <TableCell>{iss.size || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell>{iss.quantity}</TableCell>
                    <TableCell>{iss.unit}</TableCell>
                    <TableCell>{iss.issuedTo}</TableCell>
                    <TableCell>
                      {iss.issuedDate
                        ? formatDate(
                            typeof iss.issuedDate === "string"
                              ? parseISO(iss.issuedDate)
                              : iss.issuedDate,
                            "MMM dd, yyyy"
                          )
                        : "—"}
                    </TableCell>
                    <TableCell>{formatDate(iss.expiryDate)}</TableCell>
                    <TableCell>{iss.remarks || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell className="text-right flex items-center gap-2">
                      {iss.corrections?.length > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setOpenCorrection(openCorrection === iss.id ? null : iss.id)
                          }
                          title={openCorrection === iss.id ? "Hide corrections" : "Show corrections"}
                        >
                          {openCorrection === iss.id ? <ChevronDown /> : <ChevronRight />}
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenCorrection(iss)}
                        title="Correct Entry"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                  {/* Correction subrows */}
                  {openCorrection === iss.id &&
                    iss.corrections.map((corr) => (
                      <TableRow key={corr._id || corr.id || `${iss.id}-${corr.date}`} className="bg-orange-50">
                        <TableCell />
                        <TableCell colSpan={2} className="font-medium text-orange-900 capitalize">
                          {corr.type}
                        </TableCell>
                        <TableCell className="text-orange-800 font-semibold">
                          {typeof corr.oldQuantity === "number" && typeof corr.newQuantity === "number"
                            ? `${corr.oldQuantity} → ${corr.newQuantity}`
                            : (typeof corr.quantity === "number" ? corr.quantity : "—")}
                          {corr.unit ? ` ${corr.unit}` : iss.unit ? ` ${iss.unit}` : ""}
                        </TableCell>
                        <TableCell>
                          {corr.correctedBy?.name || "—"}
                        </TableCell>
                        <TableCell colSpan={2}>
                          {corr.date ? format(new Date(corr.date), "MMM dd, yyyy") : "—"}
                        </TableCell>
                        <TableCell colSpan={3}>{corr.remarks}</TableCell>
                      </TableRow>
                    ))}
                </React.Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
        {filtered.length === 0 && rows.length > 0 && (
          <div className="text-center py-8">
            <p className="text-muted-foreground">No issued stock matches your search.</p>
          </div>
        )}
        <CorrectionDialog
          open={showCorrectionDialog}
          onClose={() => setShowCorrectionDialog(false)}
          onSubmit={handleSubmitCorrection}
          issuedRecord={correctionRecord}
        />
      </CardContent>
    </Card>
  );
}

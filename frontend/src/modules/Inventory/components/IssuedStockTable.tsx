import React, { useEffect, useMemo, useState } from "react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Edit, Search, ChevronDown, ChevronRight, Eye, Package, AlertCircle, CheckCircle } from "lucide-react";
import { CorrectionDialog } from "@inventory/components/CorrectionDialog";
import { BatchTraceabilityModal } from "@inventory/components/BatchTraceabilityModal";
import { fetchIssuedStocks } from "@inventory/api/stockIssue";

import { useLabFormat } from "@/hooks/useLabFormat";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";
import { IfHasPermission } from "@/components/secure/IfHasPermission";

type EntryMode = "total" | "boxes" | "bottles" | "kits";

export interface IssuedCorrection {
  _id?: string;
  id?: string;
  type?: string;           // correction | adjustment | rejection | ...
  name?: string;           // reason/label
  date?: string | Date;
  quantity?: number;       // delta amount
  unit?: string;
  remarks?: string;
  correctedBy?: { name?: string; _id?: string } | string;
  oldQuantity?: number;
  newQuantity?: number;
  delta?: number;
}

export interface IssuedStockRow {
  _id: string;
  id?: string;

  // resolved / denormalized from backend
  itemId?: { name?: string } | string;
  itemName?: string;

  batchId?: { batchNumber?: string } | string;
  batchNumber?: string;

  // NEW FIELDS based on our server changes
  entryMode?: EntryMode;
  sizePerUnit?: number;           // ml/bottle, tests/kit, units/box
  totalBaseUnitsIssued?: number;  // quantity * sizePerUnit (or == quantity if total)

  // raw extra (for display helpers)
  numberOfBoxes?: number;
  unitsPerBox?: number;
  numberOfBottles?: number;
  volumePerBottle?: number;
  numberOfKits?: number;
  testsPerKit?: number;

  // core fields
  quantity: number;               // containers issued OR total units when entryMode=total
  unit: string;                   // item unit (ml, pcs, tests, etc)
  issuedTo: string;
  issuedBy?: { name?: string; fullName?: string } | string;
  issueDate?: string | Date;
  expiryDate?: string | Date;     // fallback
  batchExpiry?: string | Date;    // snapshot preferred
  remarks?: string;

  status?: "pending" | "approved" | "rejected" | "partial_rejection";
  approvalLog?: string;

  corrections?: IssuedCorrection[];
}

interface IssuedStockTableProps {
  issuedStocks?: IssuedStockRow[];
  loading?: boolean;
  error?: string | null;
  onCorrection?: (
    issuedRecord: IssuedStockRow,
    data: { quantity: number; unit: string; remarks?: string; type?: string }
  ) => Promise<void>;
}

const StatusBadge: React.FC<{ status?: string; lastCorrectionName?: string }> = ({
  status,
  lastCorrectionName,
}) => {
  if (!status) return <span className="text-muted-foreground">—</span>;

  if (status === "rejected") {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="destructive" className="gap-1.5">
          <AlertCircle className="h-3 w-3" />
          Issue Marked
        </Badge>
        {lastCorrectionName && (
          <Badge variant="outline" className="border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100">
            {lastCorrectionName}
          </Badge>
        )}
      </div>
    );
  }
  if (status === "approved") {
    return (
      <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200 hover:bg-green-100 gap-1.5">
        <CheckCircle className="h-3 w-3" />
        Approved
      </Badge>
    );
  }
  if (status === "pending") {
    return (
      <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50 hover:bg-amber-100">
        Pending
      </Badge>
    );
  }
  return <Badge variant="outline" className="capitalize">{status}</Badge>;
};

export default function IssuedStockTable({
  issuedStocks = [],
  loading = false,
  error = null,
  onCorrection,
}: IssuedStockTableProps) {
  const { formatDate } = useLabFormat();
  const [searchTerm, setSearchTerm] = useState("");
  const [openCorrection, setOpenCorrection] = useState<string | null>(null);
  const [showCorrectionDialog, setShowCorrectionDialog] = useState(false);
  const [correctionRecord, setCorrectionRecord] = useState<IssuedStockRow | null>(null);

  const [traceBatch, setTraceBatch] = useState<IssuedStockRow | null>(null);
  const [isTraceOpen, setIsTraceOpen] = useState(false);

  // Normalize rows
  const rows: IssuedStockRow[] = useMemo(
    () =>
      (Array.isArray(issuedStocks) ? issuedStocks : []).map((rec) => {
        const id = rec._id || rec.id!;
        const itemName =
          (typeof rec.itemId === "object" && rec.itemId?.name) ||
          rec.itemName ||
          "—";
        const batchNumber =
          (typeof rec.batchId === "object" && rec.batchId?.batchNumber) ||
          rec.batchNumber ||
          "—";

        return {
          ...rec,
          _id: id,
          itemName,
          batchNumber,
          // prefer batchExpiry snapshot if present
          expiryDate: rec.batchExpiry ?? rec.expiryDate,
          corrections: rec.corrections || [],
        };
      }),
    [issuedStocks]
  );



  // Search filter
  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [
        r.itemName,
        r.batchNumber,
        r.issuedTo,
        r.remarks,
        r.status,
        r.entryMode,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [rows, searchTerm]);

  const handleOpenCorrection = (issuedRecord: IssuedStockRow) => {
    setCorrectionRecord(issuedRecord);
    setShowCorrectionDialog(true);
  };

  const handleSubmitCorrection = async (data: {
    quantity: number;
    unit: string;
    remarks?: string;
    type?: string;
  }) => {
    if (!onCorrection || !correctionRecord) {
      toast({
        title: "Error",
        description: "Correction handler not implemented!",
        variant: "destructive",
      });
      return;
    }
    await onCorrection(correctionRecord, data);
    setShowCorrectionDialog(false);
    setCorrectionRecord(null);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-16">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            <span className="text-muted-foreground">Loading issued stock...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-16">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-destructive mb-2">Error Loading Data</h3>
            <p className="text-muted-foreground">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!rows.length) {
    return (
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-16">
          <div className="text-center">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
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
    <IfHasPermission permission="check_log">
      <Card className="shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              <CardTitle className="text-xl">Issued Stock Log</CardTitle>
              <Badge variant="secondary" className="ml-2">
                {filtered.length} {filtered.length === 1 ? 'record' : 'records'}
              </Badge>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row mt-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by item, batch, issued to, remarks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-background"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="rounded-lg border border-border/50 overflow-hidden bg-card">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/50 border-b-2">
                    <TableHead className="font-semibold text-foreground">Item</TableHead>
                    <TableHead className="font-semibold text-foreground whitespace-nowrap">Batch #</TableHead>
                    <TableHead className="font-semibold text-foreground">Mode</TableHead>
                    <TableHead className="font-semibold text-foreground">Pack Size</TableHead>
                    <TableHead className="font-semibold text-foreground">Qty</TableHead>
                    <TableHead className="font-semibold text-foreground">Total Issued</TableHead>
                    <TableHead className="font-semibold text-foreground">Issued To</TableHead>
                    <TableHead className="font-semibold text-foreground">Issued By</TableHead>
                    <TableHead className="font-semibold text-foreground">Issue Date</TableHead>
                    <TableHead className="font-semibold text-foreground">Expiry</TableHead>
                    <TableHead className="font-semibold text-foreground">Remarks</TableHead>
                    <TableHead className="font-semibold text-foreground">Status</TableHead>
                    <TableHead className="font-semibold text-foreground text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filtered.map((iss) => {
                    const lastCorr = iss.corrections?.[iss.corrections.length - 1];
                    const sizeLabel =
                      iss.entryMode === "total"
                        ? "—"
                        : `${iss.sizePerUnit ?? "—"} ${iss.unit}${iss.entryMode === "boxes"
                          ? " / box"
                          : iss.entryMode === "bottles"
                            ? " / bottle"
                            : iss.entryMode === "kits"
                              ? " / kit"
                              : ""
                        }`;

                    return (
                      <React.Fragment key={iss._id}>
                        <TableRow className="hover:bg-muted/20 transition-colors">
                          <TableCell className="font-medium">
                            {iss.itemName}
                          </TableCell>

                          <TableCell className="font-mono whitespace-nowrap text-sm bg-muted/20 rounded px-2 py-1">
                            {iss.batchNumber}
                          </TableCell>

                          <TableCell>
                            <Badge variant="outline" className="capitalize text-xs">
                              {iss.entryMode || "total"}
                            </Badge>
                          </TableCell>

                          <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                            {sizeLabel}
                          </TableCell>

                          <TableCell className="font-medium">
                            {iss.quantity}
                          </TableCell>

                          <TableCell>
                            <div className="flex flex-col ">
                              <span className="font-semibold text-primary">
                                {iss.totalBaseUnitsIssued} {iss.unit}
                              </span>
                              <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {iss.entryMode === "total"
                                  ? `${iss.quantity} ${iss.unit}`
                                  : `${iss.quantity} × ${iss.sizePerUnit ?? "—"} ${iss.unit}`}
                              </span>
                            </div>
                          </TableCell>

                          <TableCell>
                            {/* ✅ User name access properly */}
                            {iss.issuedTo?.name || iss.issuedTo?.fullName || 'Unknown User'}
                          </TableCell>
                          <TableCell>
                            {/* ✅ Issuer name access properly */}
                            {iss.issuedBy?.name || iss.issuedBy?.fullName || 'Unknown User'}
                          </TableCell>

                          <TableCell className="text-sm whitespace-nowrap">
                            {iss.issueDate ? formatDate(iss.issueDate) : "—"}
                          </TableCell>

                          <TableCell className="text-sm whitespace-nowrap">
                            {iss.expiryDate ? (
                              <span className={`${new Date(iss.expiryDate) < new Date() ? 'text-destructive font-medium' : 'text-muted-foreground'
                                }`}>
                                {formatDate(iss.expiryDate)}
                              </span>
                            ) : "—"}
                          </TableCell>

                          <TableCell>
                            <div className="max-w-[200px] truncate text-sm text-muted-foreground" title={iss.remarks || ""}>
                              {iss.remarks || "—"}
                            </div>
                          </TableCell>

                          <TableCell>
                            <StatusBadge
                              status={iss.status}
                              lastCorrectionName={lastCorr?.name}
                            />
                          </TableCell>

                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {iss.corrections?.length > 0 && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 hover:bg-muted"
                                  aria-expanded={openCorrection === iss._id}
                                  onClick={() =>
                                    setOpenCorrection(
                                      openCorrection === iss._id ? null : iss._id
                                    )
                                  }
                                  title={
                                    openCorrection === iss._id
                                      ? "Hide corrections"
                                      : "Show corrections"
                                  }
                                >
                                  {openCorrection === iss._id ? (
                                    <ChevronDown className="h-4 w-4" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4" />
                                  )}
                                </Button>
                              )}
                              <IfHasPermission permission="edit_issue">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 hover:bg-blue-50 hover:text-blue-600"
                                  onClick={() => handleOpenCorrection(iss)}
                                  title="Correct Entry"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </IfHasPermission>

                              <IfHasPermission permission="view_stockconsumption">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 hover:bg-green-50 hover:text-green-600"
                                  onClick={() => {
                                    setTraceBatch(iss);
                                    setIsTraceOpen(true);
                                  }}
                                  title="View Consumption Trace"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </IfHasPermission>
                            </div>
                          </TableCell>
                        </TableRow>

                        {/* Corrections sub-rows */}
                        {openCorrection === iss._id &&
                          (iss.corrections || []).map((corr) => (
                            <TableRow
                              key={corr._id || corr.id || `${iss._id}-${corr.date}`}
                              className="bg-orange-50/50 border-l-4 border-l-orange-200"
                            >
                              <TableCell className="pl-8">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-orange-400"></div>
                                  <span className="font-medium text-orange-900 capitalize text-sm">
                                    {corr.type || "correction"}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell colSpan={2}>
                                <Badge variant="outline" className="border-orange-200 bg-orange-100 text-orange-800">
                                  {corr.name || "—"}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-orange-800 font-medium text-sm">
                                {typeof corr.oldQuantity === "number" &&
                                  typeof corr.newQuantity === "number"
                                  ? `${corr.oldQuantity} → ${corr.newQuantity}`
                                  : typeof corr.quantity === "number"
                                    ? `Δ ${corr.quantity}`
                                    : "—"}{" "}
                                {corr.entryMode || iss.entryMode || ""}
                              </TableCell>
                              <TableCell className="text-sm">
                                {typeof corr.delta === "number" ? corr.delta : "—"}
                              </TableCell>
                              <TableCell className="text-sm">
                                {typeof corr.correctedBy === "object"
                                  ? corr.correctedBy?.name || "—"
                                  : "—"}
                              </TableCell>
                              <TableCell className="text-sm">
                                {corr.date ? formatDate(corr.date) : "—"}
                              </TableCell>
                              <TableCell colSpan={4} className="text-sm text-muted-foreground">
                                {corr.remarks || "—"}
                              </TableCell>
                            </TableRow>
                          ))}
                      </React.Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>

          {filtered.length === 0 && rows.length > 0 && (
            <div className="text-center py-12 bg-muted/10 rounded-lg mx-4 mb-4">
              <Search className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground font-medium">
                No issued stock matches your search criteria.
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Try adjusting your search terms or filters.
              </p>
            </div>
          )}

          <BatchTraceabilityModal
            issuedRecord={
              traceBatch
                ? {
                  _id: traceBatch._id,
                  itemName: traceBatch.itemName || "",
                  batchNumber: traceBatch.batchNumber || "",
                  lotNumber: traceBatch.batchNumber || "",
                  totalQuantity: traceBatch.totalBaseUnitsIssued || 0,
                  issuedQuantity: traceBatch.totalBaseUnitsIssued || 0,
                }
                : null
            }
            open={isTraceOpen}
            onOpenChange={(open) => {
              setIsTraceOpen(open);
              if (!open) setTraceBatch(null);
            }}
          />


          <CorrectionDialog
            open={showCorrectionDialog}
            onClose={() => setShowCorrectionDialog(false)}
            onSubmit={handleSubmitCorrection}
            issuedRecord={
              correctionRecord
                ? {
                  _id: correctionRecord._id,
                  itemName: correctionRecord.itemName || "—",
                  batchNumber: correctionRecord.batchNumber || "—",
                  quantity: correctionRecord.quantity ?? 0,
                  unit: correctionRecord.unit || "",
                  issuedTo:
                    typeof correctionRecord.issuedTo === "object"
                      ? (correctionRecord.issuedTo as any)?.name || "Unknown"
                      : correctionRecord.issuedTo || "Unknown",
                  issuedBy:
                    typeof correctionRecord.issuedBy === "object"
                      ? (correctionRecord.issuedBy as any)?.name || "Unknown"
                      : correctionRecord.issuedBy || "Unknown",
                  remarks: correctionRecord.remarks || "",
                  status: correctionRecord.status || "pending",
                  corrections: correctionRecord.corrections || [],
                }
                : null
            }
          />

        </CardContent>
      </Card>
    </IfHasPermission>
  );
}
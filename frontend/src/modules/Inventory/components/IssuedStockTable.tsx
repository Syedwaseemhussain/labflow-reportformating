import React, { useMemo, useState } from "react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Edit, Search, ChevronDown, ChevronRight, Eye } from "lucide-react";
import { CorrectionDialog } from "@inventory/components/CorrectionDialog";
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
        <span className="inline-flex items-center bg-orange-100 text-orange-700 border border-orange-200 rounded-full px-2 py-0.5 text-xs font-bold gap-1">
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="6" cy="6" r="5" />
            <line x1="6" y1="3.5" x2="6" y2="6.5" />
            <circle cx="6" cy="8.5" r="0.5" />
          </svg>
          Marked Issue
        </span>
        {lastCorrectionName && (
          <span className="inline-block bg-orange-200 text-orange-800 rounded-full px-2 py-0.5 text-xs font-semibold border border-orange-300">
            {lastCorrectionName}
          </span>
        )}
      </div>
    );
  }
  if (status === "approved") {
    return (
      <span className="inline-block rounded-full bg-green-100 text-green-700 border border-green-200 px-2 py-0.5 text-xs font-semibold">
        approved
      </span>
    );
  }
  if (status === "pending") {
    return (
      <span className="inline-block rounded-full bg-gray-100 text-gray-500 border border-gray-200 px-2 py-0.5 text-xs font-semibold">
        pending
      </span>
    );
  }
  return <span className="text-muted-foreground capitalize">{status}</span>;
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
    <IfHasPermission permission="check_log">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Issued Stock Log</CardTitle>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by item, batch, issued to, remarks, status, or mode…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="whitespace-nowrap">Batch #</TableHead>
                  <TableHead>Mode</TableHead>
                  <TableHead>Pack</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Total Issued</TableHead>
                  {/*<TableHead>Unit</TableHead>*/}
                  <TableHead>Issued To</TableHead>
                  <TableHead>Issued Date</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead>Remarks</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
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
                      <TableRow>
                        <TableCell className="whitespace-nowrap">
                          {iss.itemName}
                        </TableCell>

                        <TableCell className="whitespace-nowrap font-mono">
                          {iss.batchNumber}
                        </TableCell>

                        <TableCell className="capitalize whitespace-nowrap">
                          {iss.entryMode || "total"}
                        </TableCell>

                        <TableCell className="whitespace-nowrap">{sizeLabel}</TableCell>

                        <TableCell className="whitespace-nowrap">
                          {iss.quantity}
                        </TableCell>

                        <TableCell className="whitespace-nowrap">
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {iss.totalBaseUnitsIssued}-{iss.unit}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {iss.entryMode === "total"
                                ? `${iss.quantity} ${iss.unit}`
                                : `${iss.quantity} × ${iss.sizePerUnit ?? "—"}  ${iss.unit}`}
                            </span>
                          </div>
                        </TableCell>

                        {/*<TableCell className="whitespace-nowrap">{iss.unit}</TableCell>*/}

                        <TableCell className="whitespace-nowrap">
                          {iss.issuedTo}
                        </TableCell>

                        <TableCell className="whitespace-nowrap">
                          {iss.issueDate ? formatDate(iss.issueDate) : "—"}
                        </TableCell>

                        <TableCell className="whitespace-nowrap">
                          {iss.expiryDate ? formatDate(iss.expiryDate) : "—"}
                        </TableCell>

                        <TableCell>
                          <div className="overflow-x-auto max-w-[220px] whitespace-nowrap text-xs text-muted-foreground">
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
                                  <ChevronDown />
                                ) : (
                                  <ChevronRight />
                                )}
                              </Button>
                            )}
                            <IfHasPermission permission="edit_issue">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenCorrection(iss)}
                                title="Correct Entry"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </IfHasPermission>

                            <IfHasPermission permission="check_stockconsumption">
                              <Button
                                variant="ghost"
                                size="sm"
                                //onClick={() => handleOpenCorrection(iss)}
                                title="Correct Entry"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </IfHasPermission>
                          </div>
                        </TableCell>
                      </TableRow>

                      {/* Corrections sub-rows */}
                      {
                        openCorrection === iss._id &&
                        (iss.corrections || []).map((corr) => (
                          <TableRow
                            key={corr._id || corr.id || `${iss._id}-${corr.date}`}
                            className="bg-orange-50"
                          >
                            <TableCell />
                            <TableCell colSpan={2} className="font-medium text-orange-900 capitalize">
                              {corr.type || "correction"}
                            </TableCell>
                            <TableCell>
                              <span className="inline-block bg-orange-200 text-orange-800 rounded px-2 py-0.5 text-xs font-semibold">
                                {corr.name || "—"}
                              </span>
                            </TableCell>
                            <TableCell className="text-orange-800 font-semibold">
                              {typeof corr.oldQuantity === "number" &&
                                typeof corr.newQuantity === "number"
                                ? `${corr.oldQuantity} → ${corr.newQuantity}`
                                : typeof corr.quantity === "number"
                                  ? `Δ ${corr.quantity}`
                                  : "—"}{" "}
                              {corr.entryMode || iss.entryMode || ""}
                            </TableCell>
                            <TableCell>
                              {typeof corr.delta === "number" ? corr.delta : "—"}
                            </TableCell>
                            <TableCell>
                              {typeof corr.correctedBy === "object"
                                ? corr.correctedBy?.name || "—"
                                : "—"}
                            </TableCell>
                            <TableCell colSpan={2}>
                              {corr.date ? formatDate(corr.date) : "—"}
                            </TableCell>
                            <TableCell colSpan={3}>{corr.remarks || "—"}</TableCell>
                          </TableRow>
                        ))
                      }
                    </React.Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {filtered.length === 0 && rows.length > 0 && (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                No issued stock matches your search.
              </p>
            </div>
          )}

          <CorrectionDialog
            open={showCorrectionDialog}
            onClose={() => setShowCorrectionDialog(false)}
            onSubmit={handleSubmitCorrection}
            issuedRecord={correctionRecord as any}
          />
        </CardContent>
      </Card>
    </IfHasPermission >
  );
}

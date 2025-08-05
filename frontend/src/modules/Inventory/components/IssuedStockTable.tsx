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
        status: rec.status,
        approvalLog: rec.approvalLog,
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
                <TableHead className="whitespace-nowrap">Batch #</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Issued To</TableHead>
                <TableHead>Issued Date</TableHead>
                <TableHead>Expiry Date</TableHead>
                <TableHead>Remarks</TableHead>
                <TableHead>Status</TableHead>   {/* approval/reject log */}
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((iss) => (
                <React.Fragment key={iss.id}>
                  <TableRow>
                    <TableCell className="whitespace-nowrap">{iss.itemName}</TableCell>
                    <TableCell className="whitespace-nowrap">{iss.batchNumber}</TableCell>
                    <TableCell>{iss.size || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell className="whitespace-nowrap">{iss.quantity}</TableCell>
                    <TableCell className="whitespace-nowrap">{iss.unit}</TableCell>
                    <TableCell className="whitespace-nowrap">{iss.issuedTo}</TableCell>
                    <TableCell className="whitespace-nowrap">{iss.issuedDate ? formatDate(iss.issuedDate) : "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{formatDate(iss.expiryDate)}</TableCell>
                     <TableCell>
                       <div className="overflow-x-auto max-w-[200px] whitespace-nowrap text-xs text-muted-foreground">
                         {iss.remarks || "—"}
                       </div>
                     </TableCell>

                    <TableCell>
                      {iss.status === "rejected" && iss.corrections?.length > 0 ? (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center bg-orange-100 text-orange-700 border border-orange-200 rounded-full px-2 py-0.5 text-xs font-bold gap-1">
                            {/* Exclamation icon */}
                            <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" className="inline mr-1">
                              <circle cx="6" cy="6" r="5" />
                              <line x1="6" y1="3.5" x2="6" y2="6.5"/>
                              <circle cx="6" cy="8.5" r="0.5"/>
                            </svg>
                            Marked Issue
                          </span>
                          <span className="inline-block bg-orange-200 text-orange-800 rounded-full px-2 py-0.5 text-xs font-semibold ml-1 border border-orange-300">
                            {iss.corrections[iss.corrections.length - 1]?.name || "—"}
                          </span>
                        </div>
                      ) : iss.status === "approved" ? (
                        <span className="inline-block rounded-full bg-green-100 text-green-700 border border-green-200 px-2 py-0.5 text-xs font-semibold">approved</span>
                      ) : iss.status === "pending" ? (
                        <span className="inline-block rounded-full bg-gray-100 text-gray-500 border border-gray-200 px-2 py-0.5 text-xs font-semibold">pending</span>
                      ) : (
                        <span className="text-muted-foreground capitalize">{iss.status}</span>
                      )}
                    </TableCell>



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
                        <TableCell>
                            {/* Reason/IssueType as badge */}
                            <span className="inline-block bg-orange-200 text-orange-800 rounded px-2 py-0.5 text-xs font-semibold">
                              {corr.name || "—"}
                            </span>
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

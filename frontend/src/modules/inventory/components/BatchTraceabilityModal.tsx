import { useEffect, useState, useMemo, useCallback } from "react";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from "@/components/ui/dialog";
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Download, Filter, Package, User, Calendar,
    TestTube, FileText, Loader2
} from "lucide-react";
import { fetchIssuedConsumptionTrace, fetchAvailableForBatch } from "@inventory/api/stockIssue";

// -- Types --
interface BatchTraceabilityEntry {
    id: string;
    dateTime: string;
    patientName: string;
    testName: string;
    consumedQuantity: number;
    consumedBy: string;
    phase: string;
    issuedTo: string;
    notes: string;
}

interface IssuedStock {
    _id: string; // Issuance ID
    itemId: string;
    batchNumber: string;
    itemName: string;
    lotNumber: string;
    totalQuantity: number;
    issuedQuantity: number;
    // ...any other fields you want
}

interface IssuedStockTraceModalProps {
    issuedRecord: IssuedStock | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function BatchTraceabilityModal({
    issuedRecord,
    open,
    onOpenChange
}: IssuedStockTraceModalProps) {
    const [state, setState] = useState();
    const [searchTerm, setSearchTerm] = useState("");
    const [traceData, setTraceData] = useState<BatchTraceabilityEntry[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [availableStock, setAvailableStock] = useState<number | null>(null);
    const [stockLoading, setStockLoading] = useState(false);


    useEffect(() => {
        if (open && issuedRecord?._id) {
            setLoading(true);
            setError(null);
            fetchIssuedConsumptionTrace(issuedRecord._id)
                .then(data => {
                    setTraceData(
                        (data || []).map((entry: any, i: number) => ({
                            id: entry._id || String(i + 1),
                            dateTime: entry.dateTime,
                            patientName: entry.patientName,
                            testName: entry.testName,
                            consumedQuantity: entry.consumedQuantity,
                            consumedBy: entry.consumedBy,
                            phase: entry.phase,
                            issuedTo: entry.issuedTo,
                            notes: entry.notes,
                        }))
                    );
                })
                .catch(() => {
                    setError("Unable to load traceability records.");
                    setTraceData([]);
                })
                .finally(() => setLoading(false));
        } else {
            setTraceData([]);
            setError(null);
        }
    }, [open, issuedRecord?._id]);
    //console.log("issuedRecord", issuedRecord)


    useEffect(() => {
        if (!open) return; // Modal band hai, kuch na karo
        if (!issuedRecord?._id) return; // Record hi nahi mila
            
        setStockLoading(true);
        setAvailableStock(null);
        fetchAvailableForBatch({ issuanceId: issuedRecord._id })
            .then(val => setAvailableStock(Number(val)))
            .catch(() => setAvailableStock(null))
            .finally(() => setStockLoading(false));
            //console.log("issuanceId", issuanceId);
    }, [open, issuedRecord?._id]);
            






    const filteredData = useMemo(
        () =>
            traceData.filter(entry =>
                entry.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                entry.testName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                entry.consumedBy?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                entry.phase?.toLowerCase().includes(searchTerm.toLowerCase())
            ),
        [searchTerm, traceData]
    );

    const getPhaseColor = useCallback((phase: string) => {
        switch ((phase || "").toLowerCase()) {
            case "sample-collection":
                return "bg-blue-100 text-blue-800 hover:bg-blue-200";
            case "test-perform":
                return "bg-orange-100 text-orange-800 hover:bg-orange-200";
            case "quick-consume":
                return "bg-green-100 text-green-800 hover:bg-green-200";
            case "quality control":
                return "bg-purple-100 text-purple-800 hover:bg-purple-200";
            default:
                return "bg-gray-100 text-gray-800 hover:bg-gray-200";
        }
    }, []);

    const formatDateTime = useCallback((dateTime: string) => {
        if (!dateTime) return { date: "-", time: "-" };
        try {
            const date = new Date(dateTime);
            return {
                date: date.toLocaleDateString("en-GB"),
                time: date.toLocaleTimeString("en-GB", {
                    hour12: false,
                    hour: "2-digit",
                    minute: "2-digit",
                }),
            };
        } catch {
            return { date: "-", time: "-" };
        }
    }, []);

    const totalConsumed = useMemo(() =>
        filteredData.reduce((sum, entry) => sum + (Number(entry.consumedQuantity) || 0), 0),
        [filteredData]
    );

    const handleExport = useCallback(() => {
        if (filteredData.length === 0) return;

        const csvContent = [
            ["Date", "Time", "Patient Name", "Test Name", "Consumed Qty", "Consumed By", "Phase", "Issued To", "Notes"],
            ...filteredData.map(entry => {
                const { date, time } = formatDateTime(entry.dateTime);
                return [
                    date,
                    time,
                    `"${entry.patientName.replace(/"/g, '""')}"`,
                    `"${entry.testName.replace(/"/g, '""')}"`,
                    entry.consumedQuantity,
                    `"${entry.consumedBy.replace(/"/g, '""')}"`,
                    `"${entry.phase.replace(/"/g, '""')}"`,
                    `"${entry.issuedTo?.replace(/"/g, '""') || ""}"`,
                    `"${(entry.notes || "").replace(/"/g, '""')}"`,
                ];
            })
        ].map(row => row.join(",")).join("\n");

        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `issued-stock-traceability-${issuedRecord?.batchNumber || 'unknown'}.csv`);
        link.style.visibility = "hidden";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }, [filteredData, formatDateTime, issuedRecord?.batchNumber]);





    // ---- Early return if no record ----
    if (!issuedRecord) {
        return (
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent>
                    {/* For accessibility: */}
                    <DialogTitle className="sr-only">Issued Stock Traceability Report</DialogTitle>
                    <DialogDescription className="sr-only">Select an issued stock record to view its consumption traceability.</DialogDescription>
                    <div className="py-10 text-center text-muted-foreground">
                        No record selected.
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-7xl max-h-[90vh] overflow-hidden flex flex-col">
                <DialogHeader className="border-b border-border pb-4">
                    <DialogTitle className="text-xl font-bold text-foreground">
                        Issued Stock Traceability Report
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        All consumption/traceability records for this issued stock.
                    </DialogDescription>
                    <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                                <Package className="h-6 w-6 text-blue-600" />
                            </div>
                            <div>
                                <div className="flex items-center gap-4 mt-1">
                                    <span className="text-sm text-muted-foreground font-medium">
                                        {issuedRecord.itemName}
                                    </span>
                                    <Badge variant="outline" className="font-mono">
                                        {issuedRecord.batchNumber}
                                    </Badge>
                                    <Badge variant="secondary" className="font-mono">
                                        LOT: {issuedRecord.lotNumber}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" title="Filter traceability data">
                                <Filter className="h-4 w-4 mr-2" />
                                Filter
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleExport}
                                title="Export to CSV"
                                disabled={filteredData.length === 0}
                            >
                                <Download className="h-4 w-4 mr-2" />
                                Export
                            </Button>
                        </div>
                    </div>
                </DialogHeader>

                {/* Summary */}
                <div className="grid grid-cols-4 gap-4 py-4 border-b border-border">
                    <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">{filteredData.length}</div>
                        <div className="text-sm text-muted-foreground">Total Transactions</div>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">{totalConsumed}</div>
                        <div className="text-sm text-muted-foreground">Total Consumed</div>
                    </div>
                    <div className="text-center">
                        <div className="text-2xl font-bold text-orange-600">
                            {stockLoading
                                ? <Loader2 className="inline-block h-5 w-5 animate-spin text-orange-600" />
                                : (availableStock !== null
                                    ? availableStock
                                    : <span className="text-xs text-muted-foreground">-</span>
                                )
                            }
                        </div>
                        <div className="text-sm text-muted-foreground">Remaining Stock</div>
                    </div>

                    <div className="text-center">
                        <div className="text-2xl font-bold text-purple-600">
                            {new Set(filteredData.map(e => e.patientName)).size}
                        </div>
                        <div className="text-sm text-muted-foreground">Unique Patients</div>
                    </div>
                </div>

                {/* Search */}
                <div className="py-4">
                    <Input
                        placeholder="Search by patient, test, technician, or phase..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="max-w-md"
                    />
                </div>

                {/* Traceability Table */}
                <div className="flex-1 overflow-auto">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 text-blue-700">
                            <Loader2 className="h-12 w-12 mb-4 animate-spin" />
                            <div>Loading traceability records...</div>
                        </div>
                    ) : error ? (
                        <div className="text-center py-10 text-destructive">
                            <Package className="h-12 w-12 mx-auto mb-2 opacity-40" />
                            <p>{error}</p>
                            <Button
                                variant="outline"
                                className="mt-4"
                                onClick={() => window.location.reload()}
                                title="Reload page"
                            >
                                Try Again
                            </Button>
                        </div>
                    ) : (
                        <>
                            <Table>
                                <TableHeader className="sticky top-0 bg-background z-10">
                                    <TableRow className="bg-muted/50">
                                        <TableHead className="font-semibold">
                                            <div className="flex items-center gap-1">
                                                <Calendar className="h-4 w-4" />
                                                Date/Time
                                            </div>
                                        </TableHead>
                                        <TableHead className="font-semibold">
                                            <div className="flex items-center gap-1">
                                                <User className="h-4 w-4" />
                                                Patient Name
                                            </div>
                                        </TableHead>
                                        <TableHead className="font-semibold">
                                            <div className="flex items-center gap-1">
                                                <TestTube className="h-4 w-4" />
                                                Test Name
                                            </div>
                                        </TableHead>
                                        <TableHead className="font-semibold text-center">Consumed Qty</TableHead>
                                        <TableHead className="font-semibold">Consumed By</TableHead>
                                        <TableHead className="font-semibold">Phase</TableHead>
                                        {/*  <TableHead className="font-semibold">Issued To</TableHead> */}
                                        <TableHead className="font-semibold">
                                            <div className="flex items-center gap-1">
                                                <FileText className="h-4 w-4" />
                                                Notes
                                            </div>
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredData.map(entry => {
                                        const { date, time } = formatDateTime(entry.dateTime);
                                        return (
                                            <TableRow key={entry.id} className="hover:bg-muted/30">
                                                <TableCell className="font-mono">
                                                    <div className="space-y-1">
                                                        <div className="text-sm font-medium">{date}</div>
                                                        <div className="text-xs text-muted-foreground">{time}</div>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="font-medium">{entry.patientName || "-"}</TableCell>
                                                <TableCell>{entry.testName || "-"}</TableCell>
                                                <TableCell className="text-center">
                                                    <Badge variant="outline" className="font-mono">
                                                        {entry.consumedQuantity}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-sm">{entry.consumedBy || "-"}</TableCell>
                                                <TableCell>
                                                    <Badge
                                                        variant="secondary"
                                                        className={getPhaseColor(entry.phase)}
                                                    >
                                                        {entry.phase || "Unknown"}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-sm">{entry.issuedTo || "-"}</TableCell>
                                                <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                                                    {entry.notes || "-"}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>

                            {filteredData.length === 0 && !loading && (
                                <div className="text-center py-8 text-muted-foreground">
                                    <Package className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                    <p>No traceability records found {searchTerm ? "matching your search" : "for this issuance"}.</p>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}

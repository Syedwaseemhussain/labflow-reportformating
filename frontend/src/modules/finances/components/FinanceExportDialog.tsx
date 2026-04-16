import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useState, useEffect } from "react";
import {
    FileSpreadsheet,
    FileText,
    CheckCircle2,
    Clock,
    AlertCircle,
    Receipt,
    Columns3,
    Filter,
    Loader2,
    Download,
} from "lucide-react";

export function FinanceExportDialog({
    open,
    onOpenChange,
    onExport,
    availableColumns,
    dataCount,
    exporting = false
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    onExport: (format: "excel" | "pdf", options: any) => void;
    availableColumns: any[];
    dataCount: number;
    exporting?: boolean;
}) {
    const [selectedCols, setSelectedCols] = useState<string[]>([]);
    const [includePaid, setIncludePaid] = useState(true);
    const [includeUnpaid, setIncludeUnpaid] = useState(true);
    const [includePartial, setIncludePartial] = useState(true);
    const [includeExpenses, setIncludeExpenses] = useState(false);

    useEffect(() => {
        if (open) {
            setSelectedCols(availableColumns.filter(c => c.selected).map(c => c.id));
            setIncludePaid(true);
            setIncludeUnpaid(true);
            setIncludePartial(true);
            setIncludeExpenses(false);
        }
    }, [open]);

    const toggleCol = (id: string) => {
        setSelectedCols(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const exportNow = (format: "excel" | "pdf") => {
        onExport(format, {
            columns: selectedCols,
            includePaid,
            includeUnpaid,
            includePartial,
            includeExpenses
        });
    };

    const selectedFilterCount = [includePaid, includeUnpaid, includePartial, includeExpenses].filter(Boolean).length;
    const allColumnsSelected = selectedCols.length === availableColumns.length;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg sm:max-w-xl p-0 gap-0 overflow-hidden dark:bg-gray-900">
                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-700 dark:to-indigo-700 px-6 py-5 text-white">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/20 rounded-lg">
                            <Download className="h-5 w-5" />
                        </div>
                        <div>
                            <DialogHeader className="p-0 space-y-0">
                                <DialogTitle className="text-white text-lg font-semibold">
                                    Export Finance Report
                                </DialogTitle>
                                <DialogDescription className="text-blue-100 text-sm mt-0.5">
                                    Configure your export settings below
                                </DialogDescription>
                            </DialogHeader>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 mt-3">
                        <Badge className="bg-white/20 text-white border-0 hover:bg-white/30 text-xs">
                            {dataCount} records
                        </Badge>
                        <Badge className="bg-white/20 text-white border-0 hover:bg-white/30 text-xs">
                            {selectedCols.length} columns
                        </Badge>
                        <Badge className="bg-white/20 text-white border-0 hover:bg-white/30 text-xs">
                            {selectedFilterCount} filters
                        </Badge>
                    </div>
                </div>

                <div className="px-6 py-5 space-y-5 max-h-[60vh] overflow-y-auto">
                    {/* Data Filters */}
                    <div>
                        <div className="flex items-center gap-2 mb-3">
                            <Filter className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                            <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Include Data</h3>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label
                                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                                    includePaid
                                        ? "border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-900/20"
                                        : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                                }`}
                            >
                                <Checkbox checked={includePaid} onCheckedChange={v => setIncludePaid(!!v)} />
                                <CheckCircle2 className={`h-4 w-4 ${includePaid ? "text-green-600 dark:text-green-400" : "text-gray-400"}`} />
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Paid</span>
                            </label>

                            <label
                                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                                    includeUnpaid
                                        ? "border-red-300 bg-red-50 dark:border-red-700 dark:bg-red-900/20"
                                        : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                                }`}
                            >
                                <Checkbox checked={includeUnpaid} onCheckedChange={v => setIncludeUnpaid(!!v)} />
                                <AlertCircle className={`h-4 w-4 ${includeUnpaid ? "text-red-600 dark:text-red-400" : "text-gray-400"}`} />
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Unpaid</span>
                            </label>

                            <label
                                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                                    includePartial
                                        ? "border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-900/20"
                                        : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                                }`}
                            >
                                <Checkbox checked={includePartial} onCheckedChange={v => setIncludePartial(!!v)} />
                                <Clock className={`h-4 w-4 ${includePartial ? "text-amber-600 dark:text-amber-400" : "text-gray-400"}`} />
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Partial</span>
                            </label>

                            <label
                                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                                    includeExpenses
                                        ? "border-purple-300 bg-purple-50 dark:border-purple-700 dark:bg-purple-900/20"
                                        : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                                }`}
                            >
                                <Checkbox checked={includeExpenses} onCheckedChange={v => setIncludeExpenses(!!v)} />
                                <Receipt className={`h-4 w-4 ${includeExpenses ? "text-purple-600 dark:text-purple-400" : "text-gray-400"}`} />
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Expenses</span>
                            </label>
                        </div>
                    </div>

                    <Separator className="dark:bg-gray-700" />

                    {/* Columns */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <Columns3 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                                <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Columns</h3>
                                <Badge variant="secondary" className="text-xs ml-1">
                                    {selectedCols.length}/{availableColumns.length}
                                </Badge>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="text-xs text-muted-foreground mr-1">All</span>
                                <Switch
                                    checked={allColumnsSelected}
                                    onCheckedChange={(checked) => {
                                        setSelectedCols(checked ? availableColumns.map(c => c.id) : []);
                                    }}
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                            {availableColumns.map(col => (
                                <label
                                    key={col.id}
                                    className={`flex items-center gap-2 px-3 py-2 rounded-md cursor-pointer transition-all text-sm ${
                                        selectedCols.includes(col.id)
                                            ? "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300 font-medium"
                                            : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                                    }`}
                                >
                                    <Checkbox
                                        checked={selectedCols.includes(col.id)}
                                        onCheckedChange={() => toggleCol(col.id)}
                                        className="h-3.5 w-3.5"
                                    />
                                    <span className="truncate">{col.label}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="border-t dark:border-gray-700 px-6 py-4 bg-gray-50 dark:bg-gray-800/50">
                    <div className="flex flex-col sm:flex-row gap-2 sm:justify-end">
                        <Button
                            variant="outline"
                            onClick={() => exportNow("excel")}
                            disabled={exporting || selectedCols.length === 0}
                            className="gap-2 w-full sm:w-auto"
                        >
                            {exporting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <FileSpreadsheet className="h-4 w-4 text-green-600" />
                            )}
                            {exporting ? "Preparing..." : "Export Excel"}
                        </Button>
                        <Button
                            onClick={() => exportNow("pdf")}
                            disabled={exporting || selectedCols.length === 0}
                            className="gap-2 w-full sm:w-auto bg-blue-600 hover:bg-blue-700"
                        >
                            {exporting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <FileText className="h-4 w-4" />
                            )}
                            {exporting ? "Preparing..." : "Export PDF"}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

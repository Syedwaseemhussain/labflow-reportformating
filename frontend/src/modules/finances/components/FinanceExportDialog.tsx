import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useState, useEffect } from "react";

export function FinanceExportDialog({
    open,
    onOpenChange,
    onExport,
    availableColumns,
    dataCount
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    onExport: (format: "excel" | "pdf", options: any) => void;
    availableColumns: any[];
    dataCount: number;
}) {
    const [selectedCols, setSelectedCols] = useState<string[]>([]);
    const [includePaid, setIncludePaid] = useState(true);
    const [includeUnpaid, setIncludeUnpaid] = useState(true);
    const [includePartial, setIncludePartial] = useState(true);
    const [includeExpenses, setIncludeExpenses] = useState(false);

    // ✅ Sync dialog state every time it opens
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

    // console.log("Export options:", {
    //     columns: selectedCols,
    //     includePaid,
    //     includeUnpaid,
    //     includePartial,
    //     includeExpenses  // ✅ Is this true when you check the checkbox?
    // });


    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Export Finance Report</DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    <p className="text-sm text-muted-foreground">
                        {dataCount} records found — choose export filters:
                    </p>

                    {/* Filters */}
                    <div className="space-y-3 border p-4 rounded-md">
                        <p className="font-medium">Include Data:</p>

                        <div className="flex items-center space-x-2">
                            <Checkbox checked={includePaid} onCheckedChange={v => setIncludePaid(!!v)} />
                            <span>Paid Invoices</span>
                        </div>

                        <div className="flex items-center space-x-2">
                            <Checkbox checked={includeUnpaid} onCheckedChange={v => setIncludeUnpaid(!!v)} />
                            <span>Unpaid Invoices</span>
                        </div>

                        <div className="flex items-center space-x-2">
                            <Checkbox checked={includePartial} onCheckedChange={v => setIncludePartial(!!v)} />
                            <span>Partially Paid</span>
                        </div>

                        <div className="flex items-center space-x-2">
                            <Checkbox checked={includeExpenses} onCheckedChange={v => setIncludeExpenses(!!v)} />
                            <span>Include Expenses</span>
                        </div>
                    </div>

                    {/* Columns */}
                    <div className="space-y-3 border p-4 rounded-md">
                        <div className="flex items-center justify-between">
                            <p className="font-medium">Select Columns:</p>

                            <div className="flex items-center gap-2">
                                <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => setSelectedCols(availableColumns.map(c => c.id))}
                                >
                                    Select All
                                </Button>

                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setSelectedCols([])}
                                >
                                    Clear
                                </Button>
                            </div>
                        </div>

                        {availableColumns.map(col => (
                            <div key={col.id} className="flex items-center space-x-2">
                                <Checkbox
                                    checked={selectedCols.includes(col.id)}
                                    onCheckedChange={() => toggleCol(col.id)}
                                />
                                <span>{col.label}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => exportNow("excel")}>
                        Export Excel
                    </Button>
                    <Button onClick={() => exportNow("pdf")}>Export PDF</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

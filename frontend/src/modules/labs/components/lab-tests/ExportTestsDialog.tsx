"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileSpreadsheet, FileText, Loader2, Download } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Switch } from "@/components/ui/switch";
import {
    exportLabTestsToExcel, exportLabTestsToPDF, labTestExportColumns,
    type LabTest as ExportLabTest
} from "../../utils/labTestExportUtils";


interface Test {
    _id: string;
    testName: string;
    testCategory: string;
    testType: string;
    price: number;
    timeRequired?: string;
    isActive: boolean;
}

interface ExportTestsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    tests: Test[];
    formatCurrency?: (amount: number) => string;
}

export default function ExportTestsDialog({
    open,
    onOpenChange,
    tests,
    formatCurrency = (amount) => `₹${amount}`
}: ExportTestsDialogProps) {
    const { toast } = useToast();
    const [exportFormat, setExportFormat] = useState<"excel" | "pdf">("excel");
    const [selectedColumns, setSelectedColumns] = useState<string[]>([
        "testName", "testCategory", "testType", "price", "timeRequired", "status"
    ]);
    const [selectedType, setSelectedType] = useState<string>("all");
    const [selectedCategory, setSelectedCategory] = useState<string>("all");
    const [exportActiveOnly, setExportActiveOnly] = useState(true);
    const [loading, setLoading] = useState(false);

    // Get unique types and categories
    const uniqueTypes = Array.from(new Set(tests.map(t => t.testType).filter(Boolean)));
    const uniqueCategories = Array.from(new Set(tests.map(t => t.testCategory).filter(Boolean)));

    const handleExport = () => {
        try {
            setLoading(true);

            // Filter tests
            let filteredTests = [...tests];

            if (exportActiveOnly) {
                filteredTests = filteredTests.filter(test => test.isActive);
            }

            if (selectedType !== "all") {
                filteredTests = filteredTests.filter(test => test.testType === selectedType);
            }

            if (selectedCategory !== "all") {
                filteredTests = filteredTests.filter(test => test.testCategory === selectedCategory);
            }

            if (filteredTests.length === 0) {
                toast({
                    title: "No Data to Export",
                    description: "No tests match the selected filters.",
                    variant: "destructive",
                });
                return;
            }

            // Use your existing export utilities
            if (exportFormat === "excel") {
                exportLabTestsToExcel(filteredTests as ExportLabTest[], selectedColumns, formatCurrency);
            } else {
                exportLabTestsToPDF(filteredTests as ExportLabTest[], selectedColumns, formatCurrency, labTestExportColumns);
            }

            toast({
                title: "Export Successful",
                description: `Exported ${filteredTests.length} tests to ${exportFormat.toUpperCase()}`,
            });

            onOpenChange(false);

        } catch (error: any) {
            console.error("Export Error:", error);
            toast({
                title: "Export Failed",
                description: error.message || "Failed to export tests.",
                variant: "destructive",
            });
        } finally {
            setLoading(false);
        }
    };

    const handleColumnToggle = (columnId: string) => {
        setSelectedColumns(prev =>
            prev.includes(columnId)
                ? prev.filter(id => id !== columnId)
                : [...prev, columnId]
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Download className="h-5 w-5" />
                        Export Lab Tests
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Format Selection */}
                    <div className="space-y-2">
                        <Label>Export Format</Label>
                        <div className="flex gap-2">
                            <Button
                                type="button"
                                variant={exportFormat === "excel" ? "default" : "outline"}
                                onClick={() => setExportFormat("excel")}
                                className="flex-1"
                                size="sm"
                            >
                                <FileSpreadsheet className="h-4 w-4 mr-2" />
                                Excel
                            </Button>
                            <Button
                                type="button"
                                variant={exportFormat === "pdf" ? "default" : "outline"}
                                onClick={() => setExportFormat("pdf")}
                                className="flex-1"
                                size="sm"
                            >
                                <FileText className="h-4 w-4 mr-2" />
                                PDF
                            </Button>
                        </div>
                    </div>

                    {/* Status Filter */}
                    <div className="flex items-center justify-between p-3 border rounded-md">
                        <div>
                            <Label className="text-sm font-medium">Export Active Tests Only</Label>
                            <p className="text-xs text-muted-foreground">
                                {exportActiveOnly ? "Only active tests will be exported" : "All tests will be exported"}
                            </p>
                        </div>
                        <Switch
                            checked={exportActiveOnly}
                            onCheckedChange={setExportActiveOnly}
                        />
                    </div>

                    {/* Fields to Include */}
                    <div className="space-y-2">
                        <Label>Select Columns to Export</Label>
                        <div className="grid grid-cols-2 gap-2 p-3 border rounded-md max-h-40 overflow-y-auto">
                            {labTestExportColumns.map(column => (
                                <div key={column.id} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={`column-${column.id}`}
                                        checked={selectedColumns.includes(column.id)}
                                        onCheckedChange={() => handleColumnToggle(column.id)}
                                    />
                                    <Label
                                        htmlFor={`column-${column.id}`}
                                        className="text-sm cursor-pointer"
                                    >
                                        {column.label}
                                    </Label>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="type">Test Type</Label>
                                <Select value={selectedType} onValueChange={setSelectedType}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Types" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Types</SelectItem>
                                        {uniqueTypes.map(type => (
                                            <SelectItem key={type} value={type}>{type}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="category">Category</Label>
                                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Categories" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Categories</SelectItem>
                                        {uniqueCategories.map(category => (
                                            <SelectItem key={category} value={category}>{category}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-md">
                            <p className="text-sm text-blue-700 dark:text-blue-300">
                                <span className="font-semibold">Available:</span> {tests.length} tests
                                {selectedType !== 'all' && ` • Type: ${selectedType}`}
                                {selectedCategory !== 'all' && ` • Category: ${selectedCategory}`}
                                {exportActiveOnly && ` • Active only: Yes`}
                            </p>
                        </div>
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleExport} disabled={loading || selectedColumns.length === 0}>
                        {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                        Export {exportFormat.toUpperCase()}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
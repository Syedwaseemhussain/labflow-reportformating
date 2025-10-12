// components/ExportDialog.tsx
import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Download, FileText, Table } from "lucide-react";

interface ExportColumn {
  id: string;
  label: string;
  selected: boolean;
}

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onExport: (format: "excel" | "pdf", columns: string[]) => void;
  availableColumns: ExportColumn[];
  dataCount: number;
}

export const ExportDialog: React.FC<ExportDialogProps> = ({
  open,
  onOpenChange,
  onExport,
  availableColumns,
  dataCount
}) => {
  const [selectedFormat, setSelectedFormat] = useState<"excel" | "pdf">("excel");
  const [columns, setColumns] = useState<ExportColumn[]>(availableColumns);

  const toggleColumn = (id: string) => {
    setColumns(prev =>
      prev.map(col =>
        col.id === id ? { ...col, selected: !col.selected } : col
      )
    );
  };

  const selectAll = (selected: boolean) => {
    setColumns(prev => prev.map(col => ({ ...col, selected })));
  };

  const selectedCount = columns.filter(col => col.selected).length;

  const handleExport = () => {
    const selectedColumns = columns.filter(col => col.selected).map(col => col.id);
    onExport(selectedFormat, selectedColumns);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="w-5 h-5" />
            Export Reference Data
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Format Selection */}
          <div>
            <Label className="text-sm font-medium mb-3 block">Export Format</Label>
            <div className="flex gap-4">
              <Button
                variant={selectedFormat === "excel" ? "default" : "outline"}
                onClick={() => setSelectedFormat("excel")}
                className="flex-1 gap-2"
              >
                <Table className="w-4 h-4" />
                Excel (.xlsx)
              </Button>
              <Button
                variant={selectedFormat === "pdf" ? "default" : "outline"}
                onClick={() => setSelectedFormat("pdf")}
                className="flex-1 gap-2"
              >
                <FileText className="w-4 h-4" />
                PDF (.pdf)
              </Button>
            </div>
          </div>

          {/* Column Selection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <Label className="text-sm font-medium">Select Columns</Label>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{selectedCount} selected</Badge>
                <Button variant="ghost" size="sm" onClick={() => selectAll(true)}>
                  All
                </Button>
                <Button variant="ghost" size="sm" onClick={() => selectAll(false)}>
                  None
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-60 overflow-y-auto p-2 border rounded-lg">
              {columns.map((column) => (
                <div key={column.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={column.id}
                    checked={column.selected}
                    onCheckedChange={() => toggleColumn(column.id)}
                  />
                  <Label
                    htmlFor={column.id}
                    className="text-sm font-normal cursor-pointer"
                  >
                    {column.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="bg-muted/50 p-3 rounded-lg">
            <div className="text-sm text-muted-foreground">
              Exporting <strong>{dataCount} records</strong> with <strong>{selectedCount} columns</strong> as{" "}
              <strong>{selectedFormat.toUpperCase()}</strong>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleExport} disabled={selectedCount === 0}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
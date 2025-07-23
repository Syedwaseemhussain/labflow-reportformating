import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AlertTriangle, MinusCircle, Clock, ClipboardX, MoreHorizontal } from "lucide-react";

const ISSUE_OPTIONS = [
  { key: "missing", label: "Missing", icon: <MinusCircle className="w-5 h-5" /> },
  { key: "damaged", label: "Damaged", icon: <AlertTriangle className="w-5 h-5" /> },
  { key: "expired", label: "Expired", icon: <Clock className="w-5 h-5" /> },
  { key: "wrong", label: "Wrong Item", icon: <ClipboardX className="w-5 h-5" /> },
  { key: "other", label: "Other", icon: <MoreHorizontal className="w-5 h-5" /> },
];

export function MarkIssueDialog({
  open,
  onClose,
  batch,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  batch: { batchNumber: string; quantity: number; unit: string } | null;   // <- Null safety!
  onSubmit: (data: { issueType: string; quantity: number; remarks: string }) => void;
}) {
  // Reset state on open/batch change
  const [issueType, setIssueType] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(batch?.quantity || 1);
  const [remarks, setRemarks] = useState<string>("");

  useEffect(() => {
    if (batch) {
      setIssueType("");
      setQuantity(batch.quantity);
      setRemarks("");
    }
  }, [batch, open]);

  // **Guard clause: don't render if no batch**
  if (!open || !batch) return null;

  const handleSubmit = () => {
    if (!issueType) return;
    onSubmit({ issueType, quantity, remarks });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Report Issue for Batch{" "}
            <span className="font-mono">#{batch.batchNumber}</span>
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap gap-2 mt-2 mb-3">
          {ISSUE_OPTIONS.map((opt) => (
            <Button
              key={opt.key}
              variant={issueType === opt.key ? "default" : "outline"}
              className="flex flex-col items-center justify-center w-20 h-16"
              onClick={() => setIssueType(opt.key)}
              type="button"
            >
              {opt.icon}
              <span className="text-xs mt-1">{opt.label}</span>
            </Button>
          ))}
        </div>
        <div className="mb-3 flex items-center gap-2">
          <span className="font-medium">Quantity:</span>
          <input
            type="number"
            min={1}
            max={batch.quantity}
            value={quantity}
            onChange={e => {
              // Restrict value to 1...max
              const val = Math.max(1, Math.min(batch.quantity, Number(e.target.value)));
              setQuantity(val);
            }}
            className="border px-2 py-1 rounded w-20 text-center text-base"
            style={{ width: 70 }}
          />
          <span className="text-sm">{batch.unit}</span>
          <span className="text-xs text-muted-foreground ml-2">of {batch.quantity} available</span>
        </div>
        <Textarea
          placeholder="Additional remarks (optional)"
          value={remarks}
          onChange={e => setRemarks(e.target.value)}
          rows={2}
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose} type="button">Cancel</Button>
          <Button disabled={!issueType} onClick={handleSubmit} type="button">
            Submit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

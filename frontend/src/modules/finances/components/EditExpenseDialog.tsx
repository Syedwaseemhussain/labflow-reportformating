import React, { useState, useEffect } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Loader2, AlertTriangle, History } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateExpense } from "@finances/api/expenses";
import { useToast } from "@/components/ui/use-toast";
import { useLabFormat } from "@/hooks/useLabFormat";
import dayjs from "dayjs";

const PAYMENT_METHODS = [
  { value: "Cash", label: "Cash" },
  { value: "Bank Transfer", label: "Bank Transfer" },
  { value: "EasyPaisa", label: "EasyPaisa" },
  { value: "JazzCash", label: "JazzCash" },
];

const DEFAULT_CATEGORIES = ["Utility", "Salary", "Rent", "Equipment", "Maintenance", "Supplies", "Transport"];

interface EditExpenseDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  expense: any;
  onSuccess?: () => void;
}

export const EditExpenseDialog = ({ open, onOpenChange, expense, onSuccess }: EditExpenseDialogProps) => {
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { currency, formatDate, formatCurrency } = useLabFormat();

  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    category: "",
    paymentMethod: "",
    notes: "",
    date: "",
  });
  const [editReason, setEditReason] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (open && expense) {
      setFormData({
        title: expense.title || "",
        amount: String(expense.amount || ""),
        category: expense.category || "",
        paymentMethod: expense.paymentMethod || "",
        notes: expense.notes || "",
        date: expense.date ? dayjs(expense.date).format("YYYY-MM-DD") : "",
      });
      setEditReason("");
      setShowHistory(false);
    }
  }, [open, expense]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !editReason.trim()) return;

    setSaving(true);
    try {
      await updateExpense(expense._id, {
        title: formData.title,
        amount: Number(formData.amount),
        category: formData.category,
        paymentMethod: formData.paymentMethod,
        notes: formData.notes,
        date: new Date(formData.date).toISOString(),
        editReason: editReason.trim(),
      });

      toast({ title: "Expense updated successfully" });
      onSuccess?.();
      onOpenChange(false);
    } catch (err: any) {
      const message = err?.response?.data?.message || "Failed to update expense";
      toast({ title: message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const editHistory = expense?.editHistory || [];
  const isValid = formData.title && formData.amount && formData.date && formData.category && formData.paymentMethod && editReason.trim();

  if (!expense) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden dark:bg-gray-900">
        <div className="px-6 pt-6 pb-4">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle className="text-lg font-semibold dark:text-white">
                Edit Expense
              </DialogTitle>
              {editHistory.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-xs text-muted-foreground"
                  onClick={() => setShowHistory(!showHistory)}
                >
                  <History className="h-3.5 w-3.5" />
                  {editHistory.length} edit{editHistory.length > 1 ? "s" : ""}
                </Button>
              )}
            </div>
            <DialogDescription className="text-sm text-muted-foreground">
              {expense.expenseNumber || "Expense"} — editing requires a reason
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Edit History Panel */}
        {showHistory && editHistory.length > 0 && (
          <div className="mx-6 mb-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border dark:border-gray-700 max-h-32 overflow-y-auto">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wide">Edit History</p>
            <div className="space-y-2">
              {[...editHistory].reverse().map((entry: any, i: number) => (
                <div key={i} className="text-xs space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-medium dark:text-gray-300">{entry.editedByName}</span>
                    <span className="text-muted-foreground">
                      {entry.editedAt ? dayjs(entry.editedAt).format("DD MMM YYYY, hh:mm A") : ""}
                    </span>
                  </div>
                  <p className="text-muted-foreground italic">"{entry.reason}"</p>
                  {entry.previousValues && (
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {Object.keys(entry.previousValues).map((field) => (
                        <Badge key={field} variant="outline" className="text-[10px] px-1.5 py-0">
                          {field}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <Separator className="dark:bg-gray-700" />

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4 max-h-[55vh] overflow-y-auto">
          <div>
            <Label className="text-sm font-medium mb-1.5 block dark:text-gray-300">Title</Label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="dark:bg-gray-800 dark:border-gray-700"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium mb-1.5 block dark:text-gray-300">
                Amount {currency ? `(${currency})` : ""}
              </Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="dark:bg-gray-800 dark:border-gray-700"
                required
              />
            </div>
            <div>
              <Label className="text-sm font-medium mb-1.5 block dark:text-gray-300">Date</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="dark:bg-gray-800 dark:border-gray-700"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium mb-1.5 block dark:text-gray-300">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(val) => setFormData({ ...formData, category: val })}
              >
                <SelectTrigger className="dark:bg-gray-800 dark:border-gray-700">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {DEFAULT_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                  {formData.category && !DEFAULT_CATEGORIES.includes(formData.category) && (
                    <SelectItem value={formData.category}>{formData.category}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-medium mb-1.5 block dark:text-gray-300">Payment Method</Label>
              <Select
                value={formData.paymentMethod}
                onValueChange={(val) => setFormData({ ...formData, paymentMethod: val })}
              >
                <SelectTrigger className="dark:bg-gray-800 dark:border-gray-700">
                  <SelectValue placeholder="Select method" />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium mb-1.5 block dark:text-gray-300">
              Notes <span className="text-xs text-muted-foreground font-normal">(optional)</span>
            </Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Add any additional details..."
              rows={2}
              className="resize-none dark:bg-gray-800 dark:border-gray-700"
            />
          </div>

          <Separator className="dark:bg-gray-700" />

          {/* Edit reason — required */}
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              <Label className="text-sm font-medium dark:text-gray-300">
                Reason for Edit <span className="text-red-500">*</span>
              </Label>
            </div>
            <Textarea
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              placeholder="Explain why this expense is being modified..."
              rows={2}
              required
              className="resize-none border-amber-200 focus:border-amber-400 dark:bg-gray-800 dark:border-amber-700 dark:focus:border-amber-500"
            />
            <p className="text-xs text-muted-foreground mt-1">This will be recorded in the audit trail</p>
          </div>
        </form>

        {/* Footer */}
        <div className="border-t dark:border-gray-700 px-6 py-4 bg-gray-50 dark:bg-gray-800/50 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={saving || !isValid}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                Updating...
              </>
            ) : (
              "Update Expense"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

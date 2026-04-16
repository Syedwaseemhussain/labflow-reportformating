import React, { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Plus, X, Loader2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createExpense } from "@finances/api/expenses";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useLabFormat } from "@/hooks/useLabFormat";

const DEFAULT_CATEGORIES = ["Utility", "Salary", "Rent", "Equipment", "Maintenance", "Supplies", "Transport"];

const PAYMENT_METHODS = [
  { value: "Cash", label: "Cash" },
  { value: "Bank Transfer", label: "Bank Transfer" },
  { value: "EasyPaisa", label: "EasyPaisa" },
  { value: "JazzCash", label: "JazzCash" },
];

export const ExpenseForm = ({ onSuccess }: { onSuccess?: () => void }) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { currency, dateFormat } = useLabFormat();

  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    category: "",
    paymentMethod: "",
    notes: "",
    date: new Date().toISOString().split("T")[0],
  });

  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [customCategory, setCustomCategory] = useState("");
  const [showCustomCategory, setShowCustomCategory] = useState(false);

  const handleAddCategory = () => {
    const trimmed = customCategory.trim();
    if (trimmed && !categories.includes(trimmed)) {
      setCategories(prev => [...prev, trimmed]);
      setFormData(prev => ({ ...prev, category: trimmed }));
      setCustomCategory("");
      setShowCustomCategory(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      amount: "",
      category: "",
      paymentMethod: "",
      notes: "",
      date: new Date().toISOString().split("T")[0],
    });
    setCustomCategory("");
    setShowCustomCategory(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    try {
      const payload = {
        ...formData,
        amount: Number(formData.amount),
        labId: user?.labId || "",
        date: new Date(formData.date).toISOString(),
      };

      await createExpense(payload);

      toast({ title: "Expense recorded successfully" });
      onSuccess?.();
      resetForm();
      setOpen(false);
    } catch (err) {
      toast({
        title: "Failed to save expense",
        variant: "destructive",
      });
      console.error("Failed to save expense:", err);
    } finally {
      setSaving(false);
    }
  };

  const isValid = formData.title && formData.amount && formData.date && formData.category && formData.paymentMethod;

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1.5">
          <Plus className="w-4 h-4" />
          Add Expense
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden dark:bg-gray-900">
        <div className="px-6 pt-6 pb-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold dark:text-white">
              Record New Expense
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Fill in the expense details below
            </DialogDescription>
          </DialogHeader>
        </div>

        <Separator className="dark:bg-gray-700" />

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4 max-h-[65vh] overflow-y-auto">
          {/* Title + Amount row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Label className="text-sm font-medium mb-1.5 block dark:text-gray-300">
                Title <span className="text-red-500">*</span>
              </Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Lab Equipment Repair"
                required
                className="dark:bg-gray-800 dark:border-gray-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium mb-1.5 block dark:text-gray-300">
                Amount {currency ? `(${currency})` : ""} <span className="text-red-500">*</span>
              </Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="0.00"
                required
                className="dark:bg-gray-800 dark:border-gray-700"
              />
            </div>

            <div>
              <Label className="text-sm font-medium mb-1.5 block dark:text-gray-300">
                Date <span className="text-red-500">*</span>
              </Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                required
                className="dark:bg-gray-800 dark:border-gray-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium mb-1.5 block dark:text-gray-300">
                Category <span className="text-red-500">*</span>
              </Label>
              {!showCustomCategory ? (
                <Select
                  value={formData.category}
                  onValueChange={(val) => {
                    if (val === "__custom__") {
                      setShowCustomCategory(true);
                    } else {
                      setFormData({ ...formData, category: val });
                    }
                  }}
                >
                  <SelectTrigger className="dark:bg-gray-800 dark:border-gray-700">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                    <SelectItem value="__custom__" className="text-blue-600 dark:text-blue-400">
                      + Add custom...
                    </SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <div className="flex gap-1.5">
                  <Input
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Category name"
                    className="dark:bg-gray-800 dark:border-gray-700"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { e.preventDefault(); handleAddCategory(); }
                      if (e.key === "Escape") { setShowCustomCategory(false); setCustomCategory(""); }
                    }}
                  />
                  <Button type="button" size="sm" variant="outline" onClick={handleAddCategory} className="shrink-0">
                    Add
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => { setShowCustomCategory(false); setCustomCategory(""); }}
                    className="shrink-0 px-2"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>

            <div>
              <Label className="text-sm font-medium mb-1.5 block dark:text-gray-300">
                Payment Method <span className="text-red-500">*</span>
              </Label>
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
        </form>

        {/* Footer */}
        <div className="border-t dark:border-gray-700 px-6 py-4 bg-gray-50 dark:bg-gray-800/50 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={saving || !isValid}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                Saving...
              </>
            ) : (
              "Save Expense"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

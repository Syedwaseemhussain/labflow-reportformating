import React, { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createExpense } from "@finances/api/expenses";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import {useLabFormat} from "@/hooks/useLabFormat";


export const ExpenseForm = ({ onSuccess }: { onSuccess?: () => void }) => {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const { currency, dateFormat } = useLabFormat();

  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    category: "",
    paymentMethod: "",
    notes: "",
    date: "",
  });

  const [categories, setCategories] = useState(["Utility", "Salary", "Rent", "Equipment"]);
  const [customCategory, setCustomCategory] = useState("");

  const handleAddCategory = () => {
    if (customCategory && !categories.includes(customCategory)) {
      setCategories([...categories, customCategory]);
      setFormData({ ...formData, category: customCategory });
      setCustomCategory("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload = {
        ...formData,
        amount: Number(formData.amount),
        labId: user?.labId || "",
        date: new Date(formData.date).toISOString(),
      };

      await createExpense(payload);

      toast({
        title: "Expense recorded successfully!",
      });
         onSuccess?.();  // ✅ trigger parent refresh

      setFormData({
        title: "",
        amount: "",
        category: "",
        paymentMethod: "",
        notes: "",
        date: "",
      });

      setOpen(false);
    } catch (err) {
      toast({
        title: "Error saving expense",
        variant: "destructive",
      });
      console.error("❌ Failed to save expense:", err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white rounded-lg shadow-md">
          <Plus className="w-4 h-4" />
          Add Expense
        </Button>
      </DialogTrigger>

      <DialogContent className="w-full max-w-md sm:rounded-lg p-6 max-h-[90vh] overflow-y-auto">

        <DialogHeader>
          <DialogTitle className="text-xl">Record New Expense</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <Label>Title</Label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Lab Equipment Repair"
              required
            />
          </div>

          <div>
            <Label>Amount {currency ? `(${currency})` : ""}</Label>
            <Input
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              placeholder="Enter amount"
              required
            />
          </div>

          <div>
            Date <span className="text-xs text-muted-foreground">(Format: {dateFormat})</span>
            <Input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
            />
          </div>

          <div>
            <Label>Category</Label>
            <Select value={formData.category} onValueChange={(val) => setFormData({ ...formData, category: val })}>
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
                <div className="p-2 border-t">
                  <Label className="text-xs mb-1 block">Add new category</Label>
                  <Input
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Enter category"
                    className="mb-1"
                  />
                  <Button type="button" size="sm" onClick={handleAddCategory}>
                    Add
                  </Button>
                </div>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Payment Method</Label>
            <Select value={formData.paymentMethod} onValueChange={(val) => setFormData({ ...formData, paymentMethod: val })}>
              <SelectTrigger>
                <SelectValue placeholder="Select method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Cash">Cash</SelectItem>
                <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                <SelectItem value="EasyPaisa">EasyPaisa</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Notes</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Optional notes..."
            />
          </div>

          <div className="text-right">
            <Button type="submit" className="bg-red-600 hover:bg-red-700 text-white">
              Save Expense
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

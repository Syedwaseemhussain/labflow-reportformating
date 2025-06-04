import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";
import { apiClient } from "@/lib/api"; // ✅ Your centralized axios client
import { toast } from "@/components/ui/use-toast";

interface AddPaymentMethodDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void; // For refreshing payment methods list
}

export function AddPaymentMethodDialog({ isOpen, onClose, onSuccess }: AddPaymentMethodDialogProps) {
  const [methodName, setMethodName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleAddMethod = async () => {
    if (!methodName.trim()) {
      toast({
        variant: "destructive",
        title: "Payment Method Name is required.",
      });
      return;
    }

    setLoading(true);
    try {
      await apiClient.post("/invoice/payment-methods", {
        name: methodName,
        isActive,
      });

      toast({
        title: "Payment Method Added",
        description: "New payment method has been successfully added.",
      });

      setMethodName("");
      setIsActive(true);
      onClose();
      if (onSuccess) onSuccess(); // ✅ Trigger refetch if provided
    } catch (error) {
      console.error("❌ Failed to add payment method:", error);
      toast({
        variant: "destructive",
        title: "Error adding payment method",
        description: "Something went wrong. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Payment Method</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="methodName">Payment Method Name</Label>
            <Input
              id="methodName"
              placeholder="e.g., Cash, Card, EasyPaisa"
              value={methodName}
              onChange={(e) => setMethodName(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label>Active</Label>
            <Switch
              checked={isActive}
              onCheckedChange={(checked) => setIsActive(checked)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleAddMethod} disabled={loading}>
            {loading ? "Adding..." : "Add Payment Method"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

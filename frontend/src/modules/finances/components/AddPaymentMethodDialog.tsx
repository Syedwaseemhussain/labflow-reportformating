import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useState } from "react";
import { apiClient } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface AddPaymentMethodDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  existingMethods?: string[];
}

const BUILT_IN_METHODS = [
  "Cash",
  "Bank ", 
  "EasyPaisa",
  "JazzCash",
  //"Credit Card",
  //"Debit Card",
  "Online Transfer"
];

export function AddPaymentMethodDialog({ 
  isOpen, 
  onClose, 
  onSuccess, 
  existingMethods = [] 
}: AddPaymentMethodDialogProps) {
  const [methodName, setMethodName] = useState("");
  const [loading, setLoading] = useState(false); // ✅ isActive removed
  const [inputMode, setInputMode] = useState<"select" | "manual">("select");

  const availableBuiltInMethods = BUILT_IN_METHODS.filter(
    method => !existingMethods.includes(method)
  );

  const handleBuiltInSelect = (value: string) => {
    if (value === "manual") {
      setInputMode("manual");
      setMethodName("");
    } else {
      setMethodName(value);
      setInputMode("select");
    }
  };

  const handleClose = () => {
    setMethodName("");
    setInputMode("select");
    onClose();
  };

  const handleAddMethod = async () => {
    if (!methodName.trim()) {
      toast({
        variant: "destructive",
        title: "Payment Method Name is required.",
      });
      return;
    }

    if (existingMethods.includes(methodName.trim())) {
      toast({
        variant: "destructive",
        title: "Payment Method Already Exists",
        description: "This payment method is already added.",
      });
      return;
    }

    setLoading(true);
    try {
      // ✅ isActive field REMOVED - backend automatically sets it to true
      await apiClient.post("/invoice/payment-methods", {
        name: methodName.trim(),
        // isActive: true, // ❌ REMOVE THIS LINE
      });

      toast({
        title: "Payment Method Added",
        description: "New payment method has been successfully added.",
      });

      handleClose();
      if (onSuccess) onSuccess();
    } catch (error: any) {
      console.error("❌ Failed to add payment method:", error);
      toast({
        variant: "destructive",
        title: "Error adding payment method",
        description: error?.response?.data?.message || "Something went wrong. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Payment Method</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Built-in Methods Dropdown */}
          {inputMode === "select" && availableBuiltInMethods.length > 0 && (
            <div>
              <Label htmlFor="builtInMethods">Select Popular Method</Label>
              <Select onValueChange={handleBuiltInSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose from popular methods" />
                </SelectTrigger>
                <SelectContent>
                  {availableBuiltInMethods.map(method => (
                    <SelectItem key={method} value={method}>
                      {method}
                    </SelectItem>
                  ))}
                  <SelectItem value="manual">+ Add Custom Method</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Select a popular method or add custom one
              </p>
            </div>
          )}

          {/* Manual Input Field */}
          <div>
            <Label htmlFor="methodName">
              {inputMode === "manual" ? "Custom Payment Method Name" : "Selected Method"}
            </Label>
            <Input
              id="methodName"
              placeholder={
                inputMode === "manual" 
                  ? "e.g., Mobile Banking, Cheque, etc." 
                  : "Select from dropdown or choose custom"
              }
              value={methodName}
              onChange={(e) => setMethodName(e.target.value)}
              disabled={inputMode === "select" && methodName !== ""}
            />
            
            {inputMode === "manual" && availableBuiltInMethods.length > 0 && (
              <button
                type="button"
                onClick={() => setInputMode("select")}
                className="text-xs text-blue-600 hover:text-blue-800 mt-1"
              >
                ← Back to popular methods
              </button>
            )}
          </div>

          {/* ✅ Active Toggle REMOVED - Backend handles automatically */}

          {/* Existing Methods Info */}
          {existingMethods.length > 0 && (
            <div className="bg-muted/50 p-3 rounded-md">
              <p className="text-xs font-medium mb-1">Already Added Methods:</p>
              <div className="flex flex-wrap gap-1">
                {existingMethods.map(method => (
                  <span key={method} className="text-xs bg-background px-2 py-1 rounded border">
                    {method}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleAddMethod} disabled={loading || !methodName.trim()}>
            {loading ? "Adding..." : "Add Payment Method"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
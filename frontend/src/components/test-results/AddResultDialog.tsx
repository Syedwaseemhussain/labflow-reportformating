import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface TestResult {
  id: string;
  patientName: string;
  testName: string;
  visitDate: string;
  status: "pending" | "completed";
}

interface ResultData {
  value: string;
  unit: string;
  normalRange?: string;
  remarks?: string;
}

interface AddResultDialogProps {
  test: TestResult | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: ResultData) => Promise<void>;
}

export function AddResultDialog({ test, open, onOpenChange, onSave }: AddResultDialogProps) {
  const [formData, setFormData] = useState<ResultData>({
    value: "",
    unit: "",
    normalRange: "",
    remarks: ""
  });

  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await onSave(formData);
      setFormData({ value: "", unit: "", normalRange: "", remarks: "" });
    } catch (error) {
      console.error("Error saving result:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Test Result</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          {test && (
            <div className="space-y-1">
              <p className="text-sm font-medium">Patient: {test.patientName}</p>
              <p className="text-sm text-muted-foreground">Test: {test.testName}</p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="value">Result Value*</Label>
            <Input
              id="value"
              value={formData.value}
              onChange={(e) => setFormData({ ...formData, value: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="unit">Unit*</Label>
            <Input
              id="unit"
              value={formData.unit}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="normalRange">Normal Range</Label>
            <Input
              id="normalRange"
              value={formData.normalRange}
              onChange={(e) => setFormData({ ...formData, normalRange: e.target.value })}
              placeholder="e.g., 70-100"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="remarks">Remarks</Label>
            <Textarea
              id="remarks"
              value={formData.remarks}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              placeholder="Add any additional notes..."
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save Result"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
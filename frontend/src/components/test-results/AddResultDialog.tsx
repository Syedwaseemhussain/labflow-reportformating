import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api";

interface TestResult {
  id: string;               // PatientTest._id
  labTestId: string;        // LabTest._id
  patientName: string;
  testName: string;
  visitDate: string;
  status: "pending" | "completed";
  patientGender?: "male" | "female";
}

interface ParameterEntry {
  name: string;
  value: string;
  unit: string;
  normalRange: string;
}

interface AddResultDialogProps {
  test: TestResult | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: ParameterEntry[]) => Promise<void>;
}

export function AddResultDialog({ test, open, onOpenChange, onSave }: AddResultDialogProps) {
  const [parameters, setParameters] = useState<ParameterEntry[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchTestDetails = async () => {
      if (!test?.id || !test?.labTestId) return;

      try {
        const [metaRes, resultRes] = await Promise.all([
          apiClient.get(`/lab-tests/${test.labTestId}`),
          apiClient.get(`/test-results/by-patient-test/${test.id}`)
        ]);

        const testMeta = metaRes.data;
        const savedResult = resultRes.data;
        const gender = test.patientGender || "male";

        const filledParams = (testMeta.parameters || []).map((param: any, i: number) => {
          const saved = savedResult?.parameters?.find((p: any) => p.name === param.name);
          return {
            name: param.name || `Param ${i + 1}`,
            value: saved?.value || "",
            unit: saved?.unit || param.unit || "",
            normalRange: saved?.normalRange || param.normalRange || param.ranges?.[gender] || ""
          };
        });

        setParameters(filledParams);
      } catch (err) {
        console.error("❌ Failed to fetch lab test or result:", err);
      }
    };

    if (open) fetchTestDetails();
  }, [test, open]);

  const handleChange = (index: number, field: keyof ParameterEntry, value: string) => {
    const updated = [...parameters];
    updated[index][field] = value;
    setParameters(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasInvalid = parameters.some(p => p.value === "" || isNaN(Number(p.value)));
    if (hasInvalid) {
      alert("All result values must be numeric and filled.");
      return;
    }

    try {
      setIsSaving(true);
      await onSave(parameters);
      setParameters([]);
      onOpenChange(false);
    } catch (error) {
      console.error("❌ Error saving result:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enter Test Results</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-2">
          {test && (
            <div className="space-y-1">
              <p className="text-sm font-medium">Patient: {test.patientName}</p>
              <p className="text-sm text-muted-foreground">Test: {test.testName}</p>
            </div>
          )}

          {parameters.length === 0 ? (
            <p className="text-sm text-muted-foreground">No parameters available for this test.</p>
          ) : (
            parameters.map((param, index) => (
              <div key={index} className="border p-4 rounded-md space-y-2">
                <p className="text-sm font-semibold">{param.name}</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>Value*</Label>
                    <Input
                      type="text"
                      inputMode="decimal"
                      pattern="^\d*\.?\d*$"
                      value={param.value}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (/^\d*\.?\d{0,2}$/.test(val) || val === "." || val === "") {
                          handleChange(index, "value", val);
                        }
                      }}
                      required
                    />
                  </div>

                  <div>
                    <Label>Unit</Label>
                    <Input
                      value={param.unit}
                      onChange={(e) => handleChange(index, "unit", e.target.value)}
                    />
                  </div>

                  <div>
                    <Label>Normal Range</Label>
                    <Input
                      value={param.normalRange}
                      onChange={(e) => handleChange(index, "normalRange", e.target.value)}
                    />
                  </div>
                </div>
              </div>
            ))
          )}

          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving || parameters.length === 0}>
              {isSaving ? "Saving..." : "Save All Results"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { DynamicParameterInput } from "./DynamicParameterInput";

interface TestResult {
  id: string;
  labTestId: string;
  patientName: string;
  testName: string;
  visitDate: string;
  status: "pending" | "completed";
  testType?: string;
  patientGender?: "male" | "female";
}

interface ParameterEntry {
  name: string;
  value: string;
  unit: string;
  normalRange: string;
  remarks?: string;
  valueType?: "number" | "text" | string;
  classification?: {
    inputType: "text" | "number" | "dropdown";
    options?: string[];
  };
}

interface AddResultDialogProps {
  test: TestResult | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: ParameterEntry[], attachments?: any[]) => Promise<void>;
  updateStatus?: (testId: string, newStatus: string) => void;
}

export function AddResultDialog({
  test,
  open,
  onOpenChange,
  updateStatus,
}: AddResultDialogProps) {
  const [parameters, setParameters] = useState<ParameterEntry[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [testResultId, setTestResultId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const fetchTestDetails = async () => {
      if (!test?.id || !test?.labTestId) return;

      try {
        const [metaRes, resultRes] = await Promise.all([
          apiClient.get(`/lab-tests/${test.labTestId}`),
          apiClient.get(`/test-results/by-patient-test/${test.id}`),
        ]);

        const testMeta = metaRes.data;
        const savedResult = resultRes.data;

        setTestResultId(savedResult?._id || null);

        if (test.testType?.toLowerCase() !== "radiology") {
          const filledParams = (testMeta.parameters || []).map(
            (param: any, i: number) => {
              const saved = savedResult?.parameters?.find(
                (p: any) => p.name === param.name
              ) || {};

              let valueType = "text";
              if (param.classification?.inputType === "number") {
                valueType = "number";
              }

              return {
                name: param.name || `Param ${i + 1}`,
                value: saved?.value || "",
                unit: saved?.unit || param.unit || "",
                normalRange: saved?.normalRange || param.normalRange || "",
                valueType: valueType,
                classification: param.classification,
                remarks: saved?.remarks || "",
              };
            }
          );
          setParameters(filledParams);
        }
      } catch (error) {
        console.error("❌ Error:", error);
        setParameters([]);
        setTestResultId(null);
      }
    };

    if (open && test?.id && test?.labTestId) {
      fetchTestDetails();
    }
  }, [open, test?.id, test?.labTestId, test?.testType]);

  useEffect(() => {
    if (!open) {
      setParameters([]);
      setIsSaving(false);
    }
  }, [open]);

  const handleChange = (
    index: number,
    field: keyof ParameterEntry,
    value: string
  ) => {
    const updated = [...parameters];
    const param = updated[index];

    if (field === "value") {
      if (param.valueType === "number") {
        // allow number, "1-2", "3 - 5", "<5", ">10"
        if (
          value === "" ||
          /^-?\d*\.?\d*$/.test(value) ||                      // pure number
          /^\d*\.?\d*\s*-\s*\d*\.?\d*$/.test(value) ||        // range
          /^[<>]\s*\d*\.?\d*$/.test(value)                    // <5 or >10
        ) {
          param.value = value;
        }
      } else {
        param.value = value;
      }
    }
    else {
      (param as any)[field] = value;
    }

    updated[index] = param;
    setParameters(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (test?.testType?.toLowerCase() !== "radiology") {
      // ✅ FIND EMPTY PARAMETERS
      const emptyParams = parameters.filter(p => p.value.trim() === "");

      // ✅ CHECK IF ANY EMPTY PARAMS EXIST
      if (emptyParams.length > 0) {
        toast({
          title: "Missing Values",
          description: `Please fill all parameters: ${emptyParams.map(p => p.name).join(', ')}`,
          variant: "destructive",
        });
        return;
      }

      // ✅ NUMERIC VALIDATION
      const invalidNumericParams = parameters.filter(p => {
        if (p.valueType !== "number") return false;

        const val = p.value.trim();

        // pure number
        if (!isNaN(Number(val))) return false;

        // range 1-2
        if (/^\d+\.?\d*\s*-\s*\d+\.?\d*$/.test(val)) return false;

        // <5 or >10
        if (/^[<>]\s*\d+\.?\d*$/.test(val)) return false;

        return true; // invalid
      });


      if (invalidNumericParams.length > 0) {
        toast({
          title: "Invalid Numeric Values",
          description: `Please enter valid numbers for: ${invalidNumericParams.map(p => p.name).join(', ')}`,
          variant: "destructive",
        });
        return;
      }

      // ✅ FLEXIBLE DROPDOWN VALIDATION - Allow custom values
      const invalidDropdownParams = parameters.filter(p => {
        if (p.classification?.inputType === "dropdown" && p.classification.options) {
          // Allow custom values, only validate if value is obviously wrong
          const isObviouslyInvalid = p.value.trim() !== "" &&
            !p.classification.options.includes(p.value) &&
            p.value.length > 50; // Too long might be invalid

          return isObviouslyInvalid;
        }
        return false;
      });

      if (invalidDropdownParams.length > 0) {
        toast({
          title: "Check Values",
          description: `Please verify values for: ${invalidDropdownParams.map(p => p.name).join(', ')}`,
          variant: "destructive",
        });
        return;
      }
    }

    // ✅ CBC Total 100% Validation (Basophil optional)
    if (test?.testName?.toLowerCase().includes("complete blood count") || test?.testName?.toLowerCase().includes("cbc")) {
      const neutrophils = Number(parameters.find(p => p.name.toLowerCase().includes("neutrophil"))?.value || 0);
      const lymphocytes = Number(parameters.find(p => p.name.toLowerCase().includes("lymphocyte"))?.value || 0);
      const monocytes = Number(parameters.find(p => p.name.toLowerCase().includes("monocyte"))?.value || 0);
      const eosinophils = Number(parameters.find(p => p.name.toLowerCase().includes("eosinophil"))?.value || 0);

      // ✅ Optional Basophils
      const basophilsParam = parameters.find(p => p.name.toLowerCase().includes("basophil"));
      const basophils = basophilsParam ? Number(basophilsParam.value || 0) : 0;

      const total = neutrophils + lymphocytes + monocytes + eosinophils + basophils;

      if (total !== 100) {
        toast({
          title: "CBC Validation Failed",
          description: `Neutrophils + Lymphocytes + Monocytes + Eosinophils${basophilsParam ? " + Basophils" : ""} must equal 100%. Current total: ${total}%`,
          variant: "destructive",
        });
        return;
      }
    }

    setIsSaving(true);

    const cleanParameters = parameters.map(({ classification, ...param }) => param);
    try {
      const payload = {
        test: test?.labTestId,
        patientTest: test?.id,
        patient: (test as any)?.patientId,
        parameters: cleanParameters,
      };

      if (!testResultId) {
        await apiClient.post(`/test-results`, payload);
      } else {
        await apiClient.patch(`/test-results/${testResultId}`, {
          parameters: cleanParameters,
        });
      }

      await apiClient.patch(`/patient-test/${test?.id}/status`, {
        status: "completed",
      });

      updateStatus?.(test?.id, "completed");
      toast({ title: "Result saved successfully" });
      onOpenChange(false);
    } catch (error: any) {
      console.error("❌ Save error:", error);
      console.error("❌ Save error response:", error.response?.data);
      toast({
        title: "Save Failed",
        description: error.response?.data?.message || "Failed to save result",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();

      const nextIndex = index + 1;
      if (nextIndex < parameters.length) {
        const nextInput = document.querySelector(
          `[data-parameter-index="${nextIndex}"] input`
        ) as HTMLInputElement;
        nextInput?.focus();
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enter Test Results</DialogTitle>
        </DialogHeader>

        {test?.testType?.toLowerCase() === "radiology" ? (
          <p>Radiology flow here (unchanged)...</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 py-2">
            {test && (
              <div className="space-y-1">
                <p className="text-sm font-medium">Patient: {test.patientName}</p>
                <p className="text-sm text-muted-foreground">
                  Test: {test.testName}
                </p>
              </div>
            )}

            {parameters.map((param, index) => (
              <div key={index} className="border p-4 rounded-md space-y-2" data-parameter-index={index}>
                <p className="text-sm font-semibold">{param.name}</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>Value*</Label>
                    <DynamicParameterInput
                      param={param}
                      onChange={(val) => handleChange(index, "value", val)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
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
            ))}

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving || parameters.length === 0}>
                {isSaving ? "Saving..." : "Save All Results"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default AddResultDialog;

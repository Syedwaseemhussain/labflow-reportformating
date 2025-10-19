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
}

interface AddResultDialogProps {
  test: TestResult | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: ParameterEntry[], attachments?: any[]) => Promise<void>;
  updateStatus?: (testId: string, newStatus: string) => void;
}


// ✅ Temporary debug function
function getDefaultValueType(paramName: string, unit: string): "number" | "text" {
  //console.log("🔍 getDefaultValueType called with:", { paramName, unit });

  const numericParams = [
    "Specific Gravity", "pH", "RBCs", "WBCs", "Urobilinogen"
  ];

  const textParams = [
    "Color", "Appearance", "Protein", "Glucose", "Ketones",
    "Bilirubin", "Blood", "Nitrite", "Leukocyte Esterase",
    "Epithelial Cells", "Casts", "Crystals"
  ];

  if (numericParams.includes(paramName)) {
    //console.log("✅ Returning NUMBER for:", paramName);
    return "number";
  }
  if (textParams.includes(paramName)) {
    //console.log("✅ Returning TEXT for:", paramName);
    return "text";
  }

  const numericUnits = ["%", "g/dL", "mg/dL", "mm/hr", "×10^9/L", "×10^12/L", "fL", "pg", "U/L", "ratio", "10³/µL", "10⁶/µL", "/hpf", "EU/dL"];
  const result = numericUnits.includes(unit) ? "number" : "text";
  //console.log("✅ Unit-based result:", { unit, result });

  return result;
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
  const { user } = useAuth();
  const { toast } = useToast();
  const numericUnits = [
    "%", "g/dL", "mg/dL", "mm/hr", "×10^9/L", "×10^12/L",
    "fL", "pg", "U/L", "ratio", "10³/µL", "10⁶/µL", "EU/dL", "/hpf"
  ];

  const numericParameterNames = [
    "Specific Gravity", "pH", "RBCs", "WBCs"
  ];


  // 🟢 Normalize function for pathology parameters
  function sanitizeParameters(params: ParameterEntry[]): ParameterEntry[] {
    return params.map(({ ...rest }) => {
      let vt: "text" | "number" = "text"; // default fallback
      if (rest.valueType === "number") {
        vt = "number";
      } else {
        vt = "text"; // qualitative/boolean/grading etc → force text
      }
      return {
        ...rest,
        valueType: vt,
      };
    });
  }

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

              // ✅ HARDCODED correct valueTypes for Urine Test
              const getCorrectValueType = (name: string, unit: string) => {
                const numericParams = ["Specific Gravity", "pH", "RBCs", "WBCs", "Urobilinogen"];
                const textParams = ["Color", "Appearance", "Protein", "Glucose", "Ketones", "Bilirubin", "Blood", "Nitrite", "Leukocyte Esterase", "Epithelial Cells", "Casts", "Crystals"];

                if (numericParams.includes(name)) return "number";
                if (textParams.includes(name)) return "text";
                return unit === "EU/dL" || unit === "/hpf" ? "number" : "text";
              };

              const valueType = getCorrectValueType(param.name, param.unit);

              return {
                name: param.name || `Param ${i + 1}`,
                value: saved?.value || "",
                unit: saved?.unit || param.unit || "",
                normalRange: saved?.normalRange || param.normalRange || "",
                valueType: valueType,
                remarks: saved?.remarks || "",
              };
            }
          );

          //console.log("🟢 Corrected Parameters:", filledParams);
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
        if (/^-?\d*\.?\d*$/.test(value) || value === "") {
          param.value = value;
        }
      } else {
        param.value = value;
      }
    } else {
      (param as any)[field] = value;
    }

    updated[index] = param;
    setParameters(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      test?.testType?.toLowerCase() !== "radiology" &&
      parameters.length > 0
    ) {
      const hasInvalid = parameters.some(
        (p) => p.value === "" || (p.valueType === "number" && isNaN(Number(p.value)))
      );
      if (hasInvalid) {
        toast({
          title: "Invalid",
          description: "Please fill all parameter values correctly.",
          variant: "destructive",
        });
        return;
      }
    }

    setIsSaving(true);

    // 🟢 Sanitize for pathology
    const cleanParameters =
      test?.testType?.toLowerCase() === "pathology"
        ? sanitizeParameters(parameters)
        : parameters;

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
      toast({
        title: "Save Failed",
        description: error.response?.data?.message || "Failed to save result",
        variant: "destructive",
      });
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
              <div key={index} className="border p-4 rounded-md space-y-2">
                <p className="text-sm font-semibold">{param.name}</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label>Value*</Label>
                    <Input
                      type="text"
                      inputMode={param.valueType === "number" ? "decimal" : "text"}
                      value={param.value}
                      onChange={(e) => handleChange(index, "value", e.target.value)}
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

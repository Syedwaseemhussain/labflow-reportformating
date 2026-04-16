import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { DynamicParameterInput } from "./DynamicParameterInput";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { buildGraphData } from "../../utils/graph-utils";
import { ProfileGraph, TrendGraph } from "../graph/GraphComponents";
import CultureResultDialog from "./CultureResultDialog";
import { AntibioticItem } from "../lab-tests/culture.types";


interface TestResult {
  id: string;
  labTestId: string;
  patientName: string;
  testName: string;
  visitDate: string;
  status: "pending" | "completed";
  testType?: string;
  patientGender?: "male" | "female";
  patientId?: string;
  patientNo: string;
}

interface ParameterEntry {
  name: string;
  group?: string;
  value: string;
  unit: string;
  normalRange: string;
  remarks?: string;
  valueType?: "number" | "text" | "dropdown" | string;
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

function extractCleanFilename(url: string): string {
  const decoded = decodeURIComponent(url);
  const filenameWithExt = decoded.split("/").pop()?.split("?")[0] || "";
  return filenameWithExt.replace(/^\d+-/, "");
}

function normalizeValue(val?: string) {
  return val
    ?.toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function calculateAbsoluteCount(
  wbc?: string,
  percent?: string
): string | null {
  const wbcVal = Number(wbc);
  const percentVal = Number(percent);

  if (
    isNaN(wbcVal) ||
    isNaN(percentVal) ||
    wbcVal <= 0 ||
    percentVal < 0
  ) {
    return null;
  }

  return ((wbcVal * percentVal) / 100).toFixed(2);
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
  const labId = user?.labId;

  // Radiology-specific state
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submissionMode, setSubmissionMode] = useState<{ [testId: string]: string }>({});
  const currentMode = test?.id ? submissionMode[test.id] || "print" : "print";
  const [previousResults, setPreviousResults] = useState<any[]>([]);
  const [currentResult, setCurrentResult] = useState<any>(null);
  const [isCultureTest, setIsCultureTest] = useState(false);
  const [antibioticPanel, setAntibioticPanel] = useState<AntibioticItem[]>([]);

  const isRadiology = test?.testType?.toLowerCase() === "radiology";

  const [isLoading, setIsLoading] = useState(false);

  const groupedParameters = parameters.reduce<Record<string, ParameterEntry[]>>(
    (acc, param) => {
      const group = param.group || "General";
      acc[group] = acc[group] || [];
      acc[group].push(param);
      return acc;
    },
    {}
  );

  const wbcValue = parameters.find(p =>
    p.name.toLowerCase().includes("wbc")
  )?.value;

  const diffSignature = parameters
    .filter(p =>
      ["neutrophil", "lymphocyte", "eosinophil", "basophil", "monocyte"]
        .some(k => p.name.toLowerCase().includes(k))
    )
    .map(p => p.value)
    .join("|");


  useEffect(() => {
    if (!wbcValue) return;

    const absoluteMap = [
      { percentKey: "neutrophil", absoluteKey: "absolute neutrophil" },
      { percentKey: "lymphocyte", absoluteKey: "absolute lymphocyte" },
      { percentKey: "eosinophil", absoluteKey: "absolute eosinophil" },
      { percentKey: "basophil", absoluteKey: "absolute basophil" },
      { percentKey: "monocyte", absoluteKey: "absolute monocyte" },
    ];

    setParameters(prev => {
      let updated = [...prev];
      let changed = false;

      absoluteMap.forEach(({ percentKey, absoluteKey }) => {
        const percentParam = prev.find(p =>
          p.name.toLowerCase().includes(percentKey)
        );

        const absoluteIndex = prev.findIndex(p =>
          p.name.toLowerCase().includes(absoluteKey)
        );

        if (absoluteIndex === -1 || !percentParam) return;

        const absoluteValue = calculateAbsoluteCount(
          wbcValue,
          percentParam.value
        );

        if (!absoluteValue) return;

        if (updated[absoluteIndex].value !== absoluteValue) {
          updated[absoluteIndex] = {
            ...updated[absoluteIndex],
            value: absoluteValue,
          };
          changed = true;
        }
      });

      return changed ? updated : prev;
    });
  }, [wbcValue, diffSignature]);



  useEffect(() => {
    const fetchTestDetails = async () => {
      if (!test?.id || !test?.labTestId) return;
      setIsLoading(true);
      try {
        const [metaRes, resultRes] = await Promise.all([
          apiClient.get(`/lab-tests/${test.labTestId}`),
          apiClient.get(`/test-results/by-patient-test/${test.id}`),
        ]);

        setIsCultureTest(false);
        setAntibioticPanel([]);
        const testMeta = metaRes.data;
        if (testMeta.isCultureTest) {
          setIsCultureTest(true);
          setAntibioticPanel(testMeta.antibioticPanel || []);
          return; // stop normal parameter logic
        }
        const savedResult = resultRes.data;
        const gender = test.patientGender || "male";

        // ✅ SET CURRENT RESULT AND PREVIOUS RESULTS
        setCurrentResult(savedResult);
        setPreviousResults(savedResult?.previousResults || []);
        setTestResultId(savedResult?._id || null);

        // Set submission mode for radiology
        if (savedResult && test.id) {
          const mode = savedResult.printedOnly ? "print" : "upload";
          setSubmissionMode((prev) => ({ ...prev, [test.id]: mode }));
        }

        if (test.testType?.toLowerCase() !== "radiology") {
          // Lab test parameters with classification support
          const filledParams = (testMeta.parameters || []).map(
            (param: any, i: number) => {
              const saved = savedResult?.parameters?.find(
                (p: any) => p.name === param.name
              ) || {};

              let valueType = "text";
              if (param.classification?.inputType === "number") {
                valueType = "number";
              } else if (param.valueType) {
                valueType = param.valueType;
              }

              return {
                name: param.name || `Param ${i + 1}`,
                group: param.group,
                value: saved?.value || "",
                unit: saved?.unit || param.unit || "",
                normalRange: saved?.normalRange || param.normalRange || param.ranges?.[gender] || "",
                valueType: valueType,
                classification: param.classification
                  ? {
                    ...param.classification,
                    options: param.classification.options,
                  }
                  : undefined,
                remarks: saved?.remarks || "",
              };
            }
          );
          setParameters(filledParams);
        } else {
          // Radiology attachments
          setAttachments(savedResult?.attachments || []);
        }
      } catch (error) {
        console.error("❌ Error:", error);
        setParameters([]);
        setAttachments([]);
        setTestResultId(null);
      }
    };

    if (open && test?.id && test?.labTestId) {
      fetchTestDetails();
    }
  }, [open, test?.id, test?.labTestId, test?.testType, test?.patientGender]);

  useEffect(() => {
    if (!open) {
      setParameters([]);
      setAttachments([]);
      setPendingFiles([]);
      setIsSaving(false);
    }
  }, [open]);

  // Radiology file upload handlers
  const handlePendingFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setPendingFiles(Array.from(e.target.files));
    }
  };

  const handleUploadAttachments = async () => {
    if (!test?.patientId || !test?.id || !labId) return;
    setUploading(true);

    try {
      const formData = new FormData();
      pendingFiles.forEach(file => formData.append("attachments", file));
      formData.append("patientId", test.patientId);
      formData.append("testName", test.testName);
      formData.append("labId", labId);

      const { data } = await apiClient.post(
        "/upload/radiology-imagery",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      setAttachments(prev => [...prev, ...(data.attachments || [])]);
      setPendingFiles([]);
      toast({
        title: "Upload Complete",
        description: `${data.attachments.length} file(s) uploaded`,
      });
    } catch (error: any) {
      console.error("Upload failed:", error);
      toast({
        title: "Upload Failed",
        description: error.response?.data?.message || "Upload failed",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleChange = (
    index: number,
    field: keyof ParameterEntry,
    value: string
  ) => {
    setParameters(prev =>
      prev.map((param, i) => {
        if (i !== index) return param;

        switch (field) {
          case "value":
            if (param.classification?.inputType === "dropdown") {
              return { ...param, value };
            }
            if (param.classification?.inputType === "number") {
              const isValidNumber =
                value === "" ||
                /^-?\d*\.?\d*$/.test(value) ||
                /^\d*\.?\d*\s*-\s*\d*\.?\d*$/.test(value) ||
                /^[<>]\s*\d*\.?\d*$/.test(value);
              return isValidNumber ? { ...param, value } : param;
            }
            return { ...param, value };

          case "unit":
            return { ...param, unit: value.replace(/[^\w/%]/gi, "") };

          case "normalRange":
            return { ...param, normalRange: value.replace(/[^0-9A-Za-z\-.\s/<>]/g, "") };

          default:
            return { ...param, [field]: value };
        }
      })
    );
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key !== "Enter") return;

    e.preventDefault();

    const nextIndex = index + 1;
    if (nextIndex >= parameters.length) return;

    const row = document.querySelector(
      `[data-parameter-index="${nextIndex}"]`
    );

    if (!row) return;

    const valueField = row.querySelector(
      "[data-value-input]"
    ) as HTMLElement;

    valueField?.focus();
  };


  const handleLabTestSave = async () => {
    // ✅ FIND EMPTY PARAMETERS
    const emptyParams = parameters.filter(p => p.value.trim() === "");

    if (emptyParams.length > 0) {
      toast({
        title: "Missing Values",
        description: `Please fill all parameters: ${emptyParams.map(p => p.name).join(', ')}`,
        variant: "destructive",
      });
      return;
    }

    // ✅ NUMERIC VALIDATION (allows ranges and operators)
    const invalidNumericParams = parameters.filter(p => {
      if (p.classification?.inputType !== "number") return false;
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
        const isObviouslyInvalid = p.value.trim() !== "" &&
          !p.classification.options
            .map(o => normalizeValue(o))
            .includes(normalizeValue(p.value))
          &&
          p.value.length > 50;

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

    // ✅ CBC Total 100% Validation (Basophil optional)
    if (test?.testName?.toLowerCase().includes("complete blood count") ||
      test?.testName?.toLowerCase().includes("cbc")) {
      const neutrophils = Number(parameters.find(p => p.name.toLowerCase().includes("neutrophil"))?.value || 0);
      const lymphocytes = Number(parameters.find(p => p.name.toLowerCase().includes("lymphocyte"))?.value || 0);
      const monocytes = Number(parameters.find(p => p.name.toLowerCase().includes("monocyte"))?.value || 0);
      const eosinophils = Number(parameters.find(p => p.name.toLowerCase().includes("eosinophil"))?.value || 0);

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

    const cleanParameters = parameters.map((param) => {
      let valueType = "text"; // default

      if (param.classification?.inputType === "number") {
        valueType = "number";
      } else if (param.classification?.inputType === "dropdown") {
        valueType = "text"; // dropdown ko text ke taur par treat karo
      } else if (param.valueType === "number") {
        valueType = "number";
      } else {
        valueType = "text"; // default to text
      }

      return {
        name: param.name,
        group: param.group,
        value: param.value,
        unit: param.unit,
        normalRange: param.normalRange,
        remarks: param.remarks,
        valueType: valueType, // ✅ Fixed valueType
      };
    });
    try {
      const payload = {
        test: test?.labTestId,
        patientTest: test?.id,
        patient: test?.patientId,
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
      toast({
        title: "Save Failed",
        description: error.response?.data?.message || "Failed to save result",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleRadiologySave = async () => {
    if (currentMode === "upload" && attachments.length === 0) {
      toast({
        title: "Save Failed",
        description: "At least one scan/image is required.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        test: test?.labTestId,
        patientTest: test?.id,
        patient: test?.patientId,
        parameters: [],
        printedOnly: currentMode === "print",
        attachments: currentMode === "upload"
          ? attachments.map((a) => ({ url: a.url, type: a.type }))
          : [],
      };

      if (!testResultId) {
        await apiClient.post(`/test-results`, payload);
      } else {
        await apiClient.patch(`/test-results/${testResultId}`, {
          attachments: payload.attachments,
          printedOnly: payload.printedOnly,
        });
      }

      await apiClient.patch(`/patient-test/${test?.id}/status`, {
        status: "completed",
        printedOnly: currentMode === "print",
      });

      updateStatus?.(test.id, "completed");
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

  // ✅ GRAPH DATA PREPARATION (SAHI JAGAH)
  const graphResult = currentResult && previousResults.length > 0
    ? buildGraphData(currentResult, previousResults, test?.testName)
    : null;

  // if (isLoading) {
  //   return (
  //     <Dialog open={open} onOpenChange={onOpenChange}>
  //       <DialogContent className="max-w-md">
  //         <DialogHeader>
  //           <DialogTitle>Loading...</DialogTitle>
  //           <DialogDescription>Fetching test details, please wait.</DialogDescription>
  //         </DialogHeader>
  //         <div className="py-6 text-center text-sm text-muted-foreground">
  //           Loading test details...
  //         </div>
  //       </DialogContent>
  //     </Dialog>
  //   );
  // }

  if (isCultureTest) {
    return (
      <CultureResultDialog
        test={test}
        open={open}
        onOpenChange={onOpenChange}
        antibioticPanel={antibioticPanel}
        updateStatus={updateStatus}
      />
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isRadiology
              ? "Submit Radiology Images / Film"
              : isCultureTest
                ? "Enter Culture & Sensitivity Result"
                : "Enter Test Results"}
          </DialogTitle>

        </DialogHeader>

        {/* {test?.testType?.toLowerCase() === "radiology" ? ( */}
        {isRadiology ? (
          <div className="space-y-6 py-2">
            <div>
              <p className="text-sm font-medium">Patient: {test.patientName}</p>
              <p className="text-sm font-medium">Patient Id: {test.patientNo}</p>
              <p className="text-sm text-muted-foreground">Test: {test.testName}</p>
            </div>

            <div className="flex flex-col gap-2">
              <Label className="font-semibold text-sm">
                How is the scan being submitted?
              </Label>

              <div className="flex gap-6 items-center">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="resultMode"
                    value="print"
                    checked={currentMode === "print"}
                    onChange={() =>
                      setSubmissionMode(prev => ({ ...prev, [test.id]: "print" }))
                    }
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Printed Form</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="resultMode"
                    value="upload"
                    checked={currentMode === "upload"}
                    onChange={() =>
                      setSubmissionMode(prev => ({ ...prev, [test.id]: "upload" }))
                    }
                    className="w-4 h-4"
                  />
                  <span className="text-sm">Uploaded to system</span>
                </label>
              </div>
            </div>

            {currentMode === "upload" && (
              <>
                <label className="block font-semibold mb-2">
                  Attach Scan Images (JPG, PNG, PDF)
                </label>
                <div className="flex gap-3 items-center">
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    multiple
                    onChange={handlePendingFilesChange}
                    disabled={uploading || isSaving}
                    className="border p-1 rounded"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleUploadAttachments}
                    disabled={uploading || pendingFiles.length === 0}
                    variant="secondary"
                  >
                    {uploading ? (
                      <>
                        <span className="animate-spin mr-1">⏳</span>Uploading...
                      </>
                    ) : (
                      "Upload"
                    )}
                  </Button>
                </div>

                {pendingFiles.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {pendingFiles.map((file, idx) => (
                      <span
                        key={idx}
                        className="text-xs bg-blue-100 px-2 py-1 rounded border border-blue-300"
                      >
                        {file.name}
                      </span>
                    ))}
                  </div>
                )}

                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {attachments.map((a, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded"
                      >
                        {a.type === "pdf" ? (
                          <a
                            href={a.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-xs underline text-blue-600"
                          >
                            <span className="inline-block w-4 h-4">📄</span>
                            {a.name || extractCleanFilename(a.url)}
                          </a>
                        ) : (
                          <a
                            href={a.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1"
                          >
                            <img
                              src={a.url}
                              alt={a.name || "img"}
                              className="h-8 w-8 object-cover rounded border"
                            />
                            <span className="text-xs">
                              {a.name || extractCleanFilename(a.url)}
                            </span>
                          </a>
                        )}
                        <button
                          type="button"
                          className="ml-1 text-red-600 font-bold text-lg px-1 hover:text-red-800"
                          title="Remove attachment"
                          onClick={() =>
                            setAttachments(prev => prev.filter((_, i) => i !== idx))
                          }
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            <DialogFooter className="pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSaving}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isSaving || (currentMode === "upload" && attachments.length === 0)}
                onClick={handleRadiologySave}
              >
                {isSaving ? (
                  <>
                    <span className="animate-spin mr-1">⏳</span>
                    Processing...
                  </>
                ) : isRadiology ? (
                  "Submit"
                ) : (
                  "Save Results"
                )}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-6 py-2">
            {test && (
              <div className="space-y-1">
                <p className="text-sm font-medium">Patient: {test.patientName}</p>
                <p className="text-sm font-medium">Patient Id: {test.patientNo}</p>
                <p className="text-sm text-muted-foreground">Test: {test.testName}</p>
              </div>
            )}
            {Object.entries(groupedParameters).map(([group, params]) => (
              <div key={group} className="space-y-4">
                {group !== "General" && (
                  <h3 className="text-base font-bold border-b pb-1">
                    {group}
                  </h3>
                )}
                {params.map((param, index) => {
                  const globalIndex = parameters.findIndex(
                    p => p.name === param.name && p.group === param.group
                  );
                  return (
                    <div
                      key={`${group}-${param.name}`}
                      data-parameter-index={globalIndex}
                      className="border p-4 rounded-md space-y-2"
                    >
                      <p className="text-sm font-semibold">{param.name}</p>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Value */}
                        <div className="space-y-1">
                          <Label className="text-xs font-medium">Value*</Label>
                          <DynamicParameterInput
                            param={param}
                            onChange={(val) => handleChange(globalIndex, "value", val)}
                            onKeyDown={(e) => handleKeyDown(globalIndex, e)}
                          />
                        </div>
                        {/* Unit */}
                        <div className="space-y-1">
                          <Label className="text-xs font-medium">Unit</Label>
                          <Input
                            value={param.unit}
                            onChange={(e) =>
                              handleChange(globalIndex, "unit", e.target.value)
                            }
                            readOnly
                          />
                        </div>
                        {/* Range */}
                        <div className="space-y-1">
                          <Label className="text-xs font-medium">Normal Range</Label>
                          <div className="px-3 py-2 border rounded-md bg-muted text-sm">
                            {param.normalRange || "-"}
                          </div>
                        </div>

                      </div>
                    </div>
                  )
                })}
              </div>
            ))}

            {/* ✅ Graphs section - properly placed */}
            {!isCultureTest && graphResult && (
              <div className="mt-6 space-y-4">
                <h3 className="text-lg font-semibold">Trend Analysis</h3>

                {graphResult.mode === 'profile' && (
                  <div className="border rounded-lg p-4">
                    <ProfileGraph data={graphResult.graphs[0]} />
                  </div>
                )}

                {graphResult.mode === 'trend' && (
                  <div className="space-y-4">
                    {graphResult.graphs.map(g => (
                      <div key={g.label} className="border rounded-lg p-4">
                        <TrendGraph data={g} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}


            <DialogFooter className="pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <IfHasPermission permission="complete_test">
                <Button
                  type="button"
                  onClick={handleLabTestSave}
                  disabled={isSaving || parameters.length === 0}
                >
                  {isSaving ? "Saving..." : "Save All Results"}
                </Button>
              </IfHasPermission>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default AddResultDialog;
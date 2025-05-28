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
import { Loader2, FileText, Image as ImageIcon, UploadCloud } from "lucide-react";
import { uploadRadiologyAttachments } from "@/lib/api/uploads";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";


// Interface
interface TestResult {
  id: string; // PatientTest._id
  labTestId: string; // LabTest._id
  patientName: string;
  testName: string;
  visitDate: string;
  status: "pending" | "completed";
  testType?: string; // <-- ADD THIS!
  patientGender?: "male" | "female";
}

interface ParameterEntry {
  name: string;
  value: string;
  unit: string;
  normalRange: string;
  remarks?: string;
}

interface AddResultDialogProps {
  test: TestResult | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Now also accepts attachments for radiology!
  onSave: (data: ParameterEntry[], attachments?: any[]) => Promise<void>;
}

export function AddResultDialog({
  test,
  open,
  onOpenChange,
  onSave,
}: AddResultDialogProps) {
  const [parameters, setParameters] = useState<ParameterEntry[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [testResultId, setTestResultId] = useState<string | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  // For Radiology
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  // Load test parameters (for Pathology) or previous attachments (Radiology)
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
        const gender = test.patientGender || "male";
        setTestResultId(savedResult?._id || null);

        // Pathology parameters
        if (test.testType?.toLowerCase() !== "radiology") {
          const filledParams = (testMeta.parameters || []).map(
            (param: any, i: number) => {
              const saved =
                savedResult?.parameters?.find(
                  (p: any) => p.name === param.name
                ) || {};
              return {
                name: param.name || `Param ${i + 1}`,
                value: saved?.value || "",
                unit: saved?.unit || param.unit || "",
                normalRange:
                  saved?.normalRange ||
                  param.normalRange ||
                  param.ranges?.[gender] ||
                  "",
                remarks: saved?.remarks || "",
              };
            }
          );
          setParameters(filledParams);
        }

        // Radiology attachments
        if (test.testType?.toLowerCase() === "radiology") {
          setAttachments(savedResult?.attachments || []);
        }
      } catch (err) {
        setParameters([]);
        setAttachments([]);
        setTestResultId(null);
      }
    };

    if (open && test?.id && test?.labTestId) {
        fetchTestDetails();
      }
  },  [open, test?.id, test?.labTestId]);

  useEffect(() => {
    if (!open) {
      setParameters([]);
      setAttachments([]);
      setPendingFiles([]);
      setIsSaving(false);
    }
  }, [open]);


  // --- Radiology Handlers ---
  const handlePendingFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setPendingFiles(Array.from(e.target.files));
  };

  const handleUploadAttachments = async () => {
    setUploading(true);
    try {
        console.log("Radiology Attach Upload Test obj:", test);
      const formData = new FormData();
      pendingFiles.forEach((file) => formData.append("attachments", file));
       formData.append("patientId", test?.patientId || "");
      formData.append("testName", test?.testName || "");

      const { data } = await apiClient.post(
        "/upload/radiology-imagery",
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      setAttachments((prev: any[]) => [...prev, ...(data.attachments || [])]);
      setPendingFiles([]);
      console.log("Attach Upload Test:", test);

    } catch (e) {
      toast({
        title: "Upload Failed",
        description: "Upload failed.",
        variant: "destructive",
      });

    } finally {
      setUploading(false);
    }
  };

  // --- Pathology Handlers ---
  const handleChange = (
    index: number,
    field: keyof ParameterEntry,
    value: string
  ) => {
    const updated = [...parameters];
    updated[index][field] = value;
    setParameters(updated);
  };

 // --- Pathology Save Handler ---
 const handleSubmit = async (e: React.FormEvent) => {
   e.preventDefault();

   // (Validation stays the same)
   if (
     test?.testType?.toLowerCase() !== "radiology" &&
     parameters.length > 0
   ) {
     const hasInvalid = parameters.some(
       (p) => p.value === "" || isNaN(Number(p.value))
     );
     if (hasInvalid) {
       toast({
         title: "Invalid",
         description: "All result values must be numeric and filled.",
         variant: "destructive",
       });
       return;
     }
   }
   setIsSaving(true);
   try {
     const payload = {
       test: test?.labTestId,
       patientTest: test?.id,
       patient: (test as any)?.patientId,
       parameters,
     };
     if (!testResultId) {
       // CREATE if not exists
       await apiClient.post(`/test-results`, payload);
     } else {
       // UPDATE if exists
       await apiClient.patch(`/test-results/${testResultId}`, {
         parameters,
         //reportedBy: user?._id,
       });
     }
     // OPTIONAL: Mark patient-test as completed
     await apiClient.patch(`/patient-test/${test?.id}/status`, { status: "completed" });

     setParameters([]);
     setAttachments([]);
     onOpenChange(false);
   } catch (error) {
     toast({
       title: "Save Failed",
       description: JSON.stringify(error?.response?.data?.message || error?.message || "Failed to save result"),
       variant: "destructive",
     });
   } finally {
     setIsSaving(false);
   }
 };


 // --- Radiology Save Handler ---
 const handleRadiologySave = async () => {
   if (!attachments.length) {
     toast({
       title: "Save Failed",
       description: "At least one scan/image is required.",
       variant: "destructive"
     });
     return;
   }
   setIsSaving(true);
   try {
     const payload = {
       attachments: attachments.map(a => ({ url: a.url, type: a.type })),

       test: test?.labTestId,
       patientTest: test?.id,
       patient: (test as any)?.patientId,
       parameters: [],
     };
     if (!testResultId) {
       // CREATE if not exists
       await apiClient.post(`/test-results`, payload);
     } else {
       // UPDATE if exists
       await apiClient.patch(`/test-results/${testResultId}`, {
           attachments: payload.attachments,
                     // reportedBy: payload.reportedBy,
           findings: payload.findings,

         });
     }
     // OPTIONAL: Mark patient-test as completed
     await apiClient.patch(`/patient-test/${test?.id}/status`, { status: "completed" });

     setAttachments([]);
     onOpenChange(false);
   } catch (error) {
     toast({
       title: "Save Failed",
       description: JSON.stringify(error?.response?.data?.message || error?.message || "Failed to save result"),
       variant: "destructive",
     });
   } finally {
     setIsSaving(false);
   }
 };


  // ----------- MAIN DIALOG -----------
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enter Test Results</DialogTitle>
        </DialogHeader>

        {/* --- RADIOLOGY MODE --- */}
        {test?.testType?.toLowerCase() === "radiology" ? (
          <div className="space-y-6 py-2">
            <div>
              <p className="text-sm font-medium">Patient: {test.patientName}</p>
              <p className="text-sm text-muted-foreground">
                Test: {test.testName}
              </p>
            </div>

            <div>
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
                    <>Upload</>
                  )}
                </Button>
              </div>

              {/* Pending files (before upload) */}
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

              {/* Uploaded previews */}
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {attachments.map((a: any, idx: number) => (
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
                          {a.name || a.url.split("/").pop()}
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
                          <span className="text-xs">{a.name || a.url.split("/").pop()}</span>
                        </a>
                      )}
                        {/* Show only if not readOnly */}
                         {/*{!readOnly && (*/}
                            <button
                                    type="button"
                                    className="ml-1 text-red-600 font-bold text-lg px-1 hover:text-red-800"
                                    title="Remove attachment"
                                    onClick={() => setAttachments((prev: any[]) => prev.filter((_, i) => i !== idx))}
                                  >
                                    ×
                            </button>
                         {/*)}*/}
                    </div>
                  ))}
                </div>
              )}
            </div>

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
                disabled={isSaving || attachments.length === 0}
                onClick={handleRadiologySave}
              >
                {isSaving ? (
                  <>
                    <span className="animate-spin mr-1">⏳</span>Saving...
                  </>
                ) : (
                  <>Save All Results</>
                )}
              </Button>
            </DialogFooter>
          </div>
        ) : (
                 // -------- PATHOLOGY FORM --------
          <form onSubmit={handleSubmit} className="space-y-6 py-2">
            {test && (
              <div className="space-y-1">
                <p className="text-sm font-medium">Patient: {test.patientName}</p>
                <p className="text-sm text-muted-foreground">
                  Test: {test.testName}
                </p>
              </div>
            )}
            {parameters.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No parameters available for this test.
              </p>
            ) : (
              parameters.map((param, index) => (
                <div
                  key={index}
                  className="border p-4 rounded-md space-y-2"
                >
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
                          if (
                            /^\d*\.?\d{0,2}$/.test(val) ||
                            val === "." ||
                            val === ""
                          ) {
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
                        onChange={(e) =>
                          handleChange(index, "unit", e.target.value)
                        }
                      />
                    </div>
                    <div>
                      <Label>Normal Range</Label>
                      <Input
                        value={param.normalRange}
                        onChange={(e) =>
                          handleChange(index, "normalRange", e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
            <DialogFooter className="pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSaving || parameters.length === 0}
              >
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

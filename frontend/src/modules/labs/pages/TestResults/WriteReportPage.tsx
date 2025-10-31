import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { uploadRadiologyAttachments } from "@/lib/api/uploads"; // ✅
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, CardContent } from "@/components/ui/card";
import { calculateAge } from "@/lib/utils";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import Quill from "quill";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useLabFormat } from "@/hooks/useLabFormat";
import { Loader2, Save, FileText, User, CalendarDays, Activity, UploadCloud, Eye } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";


function extractCleanFilename(url: string): string {
  const decoded = decodeURIComponent(url);
  const filenameWithExt = decoded.split("/").pop()?.split("?")[0] || "";
  return filenameWithExt.replace(/^\d+-/, ""); // remove leading timestamp
}

const Size = Quill.import('attributors/style/size');
Size.whitelist = ['12px', '14px', '16px', '18px', '20px', '24px', '32px'];
Quill.register(Size, true);



export default function WriteReportPage() {
  const { user } = useAuth();
  const { patientTestId } = useParams();
  const [attachments, setAttachments] = useState<any[]>([]);
  const [patientInfo, setPatientInfo] = useState<any>(null);
  const [parameters, setParameters] = useState<any[]>([]);
  const [testMeta, setTestMeta] = useState<{ name: string; type: string }>({ name: "-", type: "-" });
  const [remarks, setRemarks] = useState("");
  const [visitDate, setVisitDate] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [testResultId, setTestResultId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const { formatDate } = useLabFormat();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [printedOnly, setPrintedOnly] = useState(false); // 🔄 Track this if you allow toggle


  useEffect(() => {
    const fetchReportData = async () => {
      try {
        setLoading(true);
        const resultRes = await apiClient.get(`/test-results/by-patient-test/${patientTestId}`);
        const result = resultRes.data;
        const patientTest = result?.patientTest;
        const testType = (patientTest?.test?.testType || patientTest?.test?.domain || "").toLowerCase();
        const isRadiology = testType === "radiology";

        setPatientInfo(patientTest?.patient || null);
        setParameters(result?.parameters || []);
        setRemarks(result?.doctorRemarks || "");
        setVisitDate(result?.createdAt || null);
        setTestResultId(result?._id || null);
        setAttachments(result?.attachments || []); // Load previously attached files if any

        setTestMeta({
          name: patientTest?.test?.testName || "-",
          type: patientTest?.test?.testType || patientTest?.test?.domain || "-"
        });
        setRemarks(
          isRadiology ? result?.findings || "" : result?.doctorRemarks || ""
        );
      } catch (err: any) {
        if (err?.response?.status === 404) {
          // Create default for new
          const ptRes = await apiClient.get(`/patient-test/${patientTestId}`);
          const pt = ptRes.data;
          const createRes = await apiClient.post(`/test-results`, {
            test: pt?.test,
            patient: pt?.patient,
            patientTest: pt?._id,
            parameters: [],
          });
          const created = createRes.data;
          setPatientInfo(pt?.patient);
          setVisitDate(created?.createdAt || null);
          setRemarks("");
          setParameters([]);
          setTestResultId(created._id);
          setTestMeta({
            name: pt?.test?.testName || "-",
            type: pt?.test?.testType || pt?.test?.domain || "-"
          });
          setAttachments([]);
        } else {
          toast({
            title: "Error",
            description: "Failed to fetch test result data",
            variant: "destructive",
          });
        }
      } finally {
        setLoading(false);
      }
    };
    if (patientTestId) fetchReportData();
  }, [patientTestId]);

  const isRadiology = testMeta.type?.toLowerCase() === "radiology";

  // Pathology save conditions
  const hasFilledParameters = parameters.some((p) => p.value && String(p.value).trim() !== "");
  const canSavePathology = !isRadiology && hasFilledParameters && remarks.trim().length > 0;

  // Radiology save conditions
  const canSaveRadiology = isRadiology && remarks.trim().length > 0 && (attachments.length > 0 || printedOnly === true);
  const canSave = isRadiology ? canSaveRadiology : canSavePathology;
  // Add this at the top, after isRadiology:
  const isDoctor = user?.role?.name?.toLowerCase() === "doctor"; // Adjust according to your role logic
  const readOnlyAttachments = isRadiology && isDoctor; // Only doctor can't upload/remove

  useEffect(() => {
    if (
      isRadiology &&
      !readOnlyAttachments && // means it's not a doctor
      remarks.trim().length > 0 &&
      attachments.length === 0 &&
      !printedOnly
    ) {
      setPrintedOnly(true); // ✅ Auto check the box
    }
  }, [remarks, attachments, printedOnly, isRadiology, readOnlyAttachments]);



  // --- Attachment logic (Radiology only) ---
  const handlePendingFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setPendingFiles(Array.from(e.target.files));
    }
  };

  const handleUploadAttachments = async () => {
    if (!pendingFiles.length || !patientInfo?.patientId || !testMeta.name) return;
    setUploading(true);
    try {
      const { attachments: uploaded } = await uploadRadiologyAttachments(
        pendingFiles,
        patientInfo.patientId,
        testMeta.name
      );
      setAttachments((prev) => [...prev, ...uploaded]);
      setPendingFiles([]);
      toast({ title: "Attachments uploaded", description: `${uploaded.length} file(s) uploaded.` });
    } catch (err) {
      toast({ title: "Upload Failed", description: "Could not upload attachments", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    try {
      if (!testResultId) {
        toast({
          title: "Error",
          description: "No test result to update",
          variant: "destructive",
        });
        return;
      }
      setIsSaving(true);

      // Save Doctor Remarks / Findings & Attachments
      await apiClient.patch(`/test-results/${testResultId}`, {

        findings: isRadiology ? remarks : undefined,
        doctorRemarks: !isRadiology ? remarks : undefined,
        reportedBy: user?._id,
        attachments: isRadiology ? attachments : undefined,
        printedOnly: isRadiology ? printedOnly : undefined,
      });

      // Mark test as "approved"
      await apiClient.patch(`/patient-test/${patientTestId}/status`, {

        status: "approved",
        printedOnly: Boolean(printedOnly),

      });

      toast({
        title: "Report Finalized",
        description: "Doctor's remarks saved and test marked as approved",
      });
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to save remarks",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }


  };

  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between border-b pb-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Doctor's Report</h1>
          <p className="text-muted-foreground">
            Complete the clinical interpretation and recommendations
          </p>
        </div>
        <Badge variant="outline" className="bg-primary/10 text-primary font-medium px-3 py-1 text-sm">
          {testMeta.type}
        </Badge>
      </div>

      {patientInfo && (
        <Card className="overflow-hidden border-0 shadow-md">
          <div className="bg-gradient-to-r from-lab-blue/90 to-lab-teal/80 p-4 text-white">
            <CardTitle className="text-xl font-medium flex items-center gap-2">
              <User className="h-5 w-5" /> Patient Information
            </CardTitle>
          </div>
          <CardContent className="p-6 bg-gradient-to-b from-lab-lightBlue/30 to-card">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Patient ID</p>
                <p className="font-medium">{patientInfo?.patientId || "-"}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Full Name</p>
                <p className="font-medium">{patientInfo?.fullName || "-"}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Gender</p>
                <p className="font-medium">{patientInfo?.gender
                  ? patientInfo.gender.charAt(0).toUpperCase() + patientInfo.gender.slice(1) : "-"}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Age</p>
                <p className="font-medium">{calculateAge(patientInfo?.dateOfBirth)} </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Visit Date</p>
                <p className="font-medium flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  {visitDate ? formatDate(visitDate) : "-"}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Test Name</p>
                <p className="font-medium">{testMeta.name}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Only Pathology: Parameters Table */}
      {!isRadiology && parameters.length > 0 && (
        <Card className="shadow-md border-0">
          <div className="bg-gradient-to-r from-lab-teal/90 to-lab-green/80 p-4 text-white">
            <CardTitle className="text-xl font-medium flex items-center gap-2">
              <Activity className="h-5 w-5" /> Test Results
            </CardTitle>
          </div>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/50 border-b">
                    <th className="text-left font-medium text-muted-foreground p-4">Parameter</th>
                    <th className="text-left font-medium text-muted-foreground p-4">Result</th>
                    <th className="text-left font-medium text-muted-foreground p-4">Unit</th>
                    <th className="text-left font-medium text-muted-foreground p-4">Normal Range</th>
                    <th className="text-left font-medium text-muted-foreground p-4">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {parameters.map((p, i) => {
                    const isAbnormal = p.value && p.normalRange && !p.isNormal;
                    return (
                      <tr key={i} className={`border-b ${i % 2 === 0 ? 'bg-card' : 'bg-muted'} hover:bg-muted/50 transition-colors`}>
                        <td className="p-4 font-medium">{p.name}</td>
                        <td className={`p-4 ${isAbnormal ? 'text-destructive font-medium' : ''}`}>
                          {p.value}
                        </td>
                        <td className="p-4 text-muted-foreground">
                          {p.unit || "-"}
                        </td>
                        <td className="p-4 text-muted-foreground">
                          {p.normalRange || "Not specified"}
                        </td>
                        <td className="p-4 text-muted-foreground">{p.remarks || "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Findings/Remarks & Attachments (Radiology) */}
      <Card className="border-0 shadow-md">
        <div className="bg-gradient-to-r from-lab-blue/90 to-lab-blue/70 p-4 text-white">
          <CardTitle className="text-xl font-medium">
            {isRadiology ? "Radiologist's Findings" : "Doctor's Interpretation"}
          </CardTitle>
        </div>
        <CardContent className="p-6 space-y-4">
          <div className="bg-card rounded-md border text-foreground">
            <ReactQuill
              value={remarks}
              onChange={setRemarks}
              theme="snow"
              placeholder={
                isRadiology
                  ? "Write radiology findings, impressions, or advice..."
                  : "Write clinical interpretation, findings or advice..."
              }
              modules={{
                toolbar: [
                  [{ font: [] }],                 // Font family
                  [{ size: [] }],                   // Font sizes
                  [{ header: [1, 2, 3, 4] }], // Heading 1, 2, 3, 4, and normal
                  ["bold", "italic", "underline"],
                  [{ list: "ordered" }, { list: "bullet" }],
                  ["clean"]
                ]
              }}
            />
          </div>
          {/* Radiology attachments */}
          {isRadiology && (
            <div className="mt-4">
              <label className="block font-medium mb-2">Scan Images & Files</label>
              {/* Uploaded attachments (view only for doctor) */}
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {attachments.map((a, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-muted rounded px-2 py-1">
                      {a.type === "pdf" ? (
                        <>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            asChild
                            title="View PDF"
                          >
                            <a href={a.url} target="_blank" rel="noopener noreferrer" >
                              <Eye className="h-5 w-5 text-blue-600" />
                            </a>
                          </Button>
                          <span
                            className="text-xs max-w-[240px] truncate cursor-help"
                            title={extractCleanFilename(a.url)}
                          >
                            {extractCleanFilename(a.url)}
                          </span>



                        </>
                      ) : (
                        <>
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            asChild
                            title="View Image"
                          >
                            <a href={a.url} target="_blank" rel="noopener noreferrer">
                              <img
                                src={a.url}
                                alt={a.name || "attachment"}
                                className="h-8 w-8 object-cover rounded border"
                              />
                            </a>
                          </Button>
                          <span
                            className="text-xs max-w-[240px] truncate cursor-help"
                            title={extractCleanFilename(a.url)}
                          >
                            {extractCleanFilename(a.url)}
                          </span>


                        </>
                      )}

                    </div>
                  ))}
                </div>
              )}

              {/* Printed form */}

              {isRadiology && remarks.trim().length > 0 && attachments.length === 0 && !readOnlyAttachments && (
                <div className="text-sm text-yellow-600 mt-2">
                  No scans uploaded. Scans provided in "Printed Form".
                </div>
              )}


              {/* If doctor, show a message */}
              {readOnlyAttachments && (
                <div className="text-xs text-muted-foreground mt-2 italic">
                  Attachments are view-only for doctors. Only scan images uploaded by technicians are shown here.
                </div>
              )}
            </div>
          )}

          <div className="mt-6 space-y-2">
            <label className="block font-medium text-sm">Reported By</label>
            <Input
              value={user?.name || ""}
              readOnly
              className="bg-muted"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end pt-4">
        <Button
          onClick={handleSave}
          disabled={isSaving || !canSave}
          className="px-6"
          size="lg"
        >
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" /> Save Report
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
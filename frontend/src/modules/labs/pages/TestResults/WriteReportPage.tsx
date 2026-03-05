import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { uploadRadiologyAttachments } from "@/lib/api/uploads";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, CardContent } from "@/components/ui/card";
import { calculateAge } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useLabFormat } from "@/hooks/useLabFormat";
import {
  Loader2,
  Save,
  FileText,
  User,
  CalendarDays,
  Activity,
  UploadCloud,
  Eye,
  Download,
  FileEdit
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import CultureReportViewer from "../../components/reports/CultureReportViewer";

// ✅ REUSABLE COMPONENTS
import RichTextEditor from "@/components/RichTextEditor";
import QuillContentView from "@/components/RichTextEditor/QuillContentView";

// Utility function
function extractCleanFilename(url: string): string {
  const decoded = decodeURIComponent(url);
  const filenameWithExt = decoded.split("/").pop()?.split("?")[0] || "";
  return filenameWithExt.replace(/^\d+-/, "");
}

export default function WriteReportPage() {
  const { user } = useAuth();
  const { patientTestId } = useParams();
  const { formatDate } = useLabFormat();
  const { toast } = useToast();

  // State variables
  const [patientInfo, setPatientInfo] = useState<any>(null);
  const [parameters, setParameters] = useState<any[]>([]);
  const [testMeta, setTestMeta] = useState<{
    name: string;
    type: string;
    modality?: string; // Add modality for template filtering
  }>({ name: "-", type: "-" });

  const [remarks, setRemarks] = useState("");
  const [visitDate, setVisitDate] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [testResultId, setTestResultId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [printedOnly, setPrintedOnly] = useState(false);

  // ✅ NEW: Template States
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [templateLoading, setTemplateLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"write" | "templates">("write");

  // Determine if radiology test
  const isRadiology = testMeta.type?.toLowerCase() === "radiology";
  const isDoctor = user?.role?.name?.toLowerCase() === "doctor";

  const [cultureData, setCultureData] = useState<any>(null);
  const isCulture = cultureData !== null;

  const [noInterpretationRequired, setNoInterpretationRequired] = useState(false);

  // Fetch test data
  useEffect(() => {
    const fetchReportData = async () => {
      try {
        setLoading(true);

        const resultRes = await apiClient.get(`/test-results/by-patient-test/${patientTestId}`);
        const result = resultRes.data;
        const patientTest = result?.patientTest;

        setCultureData(result?.cultureData || null);
        setParameters(result?.parameters || []);

        const testType =
          (patientTest?.test?.testType || patientTest?.test?.domain || "").toLowerCase();

        const isRadiologyTest = testType === "radiology";

        setPatientInfo(patientTest?.patient || null);
        setVisitDate(result?.createdAt || null);
        setTestResultId(result?._id || null);
        setAttachments(result?.attachments || []);

        const testName = patientTest?.test?.testName || "";

        let modality = "USG";

        if (testName.includes("X-Ray") || testName.includes("XRAY")) modality = "XRAY";
        else if (testName.includes("CT")) modality = "CT";
        else if (testName.includes("MRI")) modality = "MRI";
        else if (testName.includes("ECG")) modality = "ECG";

        setTestMeta({
          name: testName || "-",
          type: patientTest?.test?.testType || patientTest?.test?.domain || "-",
          modality
        });

        setRemarks(isRadiologyTest ? result?.findings || "" : result?.doctorRemarks || "");
        setNoInterpretationRequired(result?.noInterpretationRequired || false);
        if (isRadiologyTest && user?.labId) {
          fetchLabTemplates(modality);
        }

      } catch (err: any) {

        if (err?.response?.status === 404) {
          await createNewTestResult();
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

  }, [patientTestId, user?.labId]);

  // Create new test result
  const createNewTestResult = async () => {
    try {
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

      const testName = pt?.test?.testName || "";
      let modality = "USG";
      if (testName.includes("X-Ray")) modality = "XRAY";
      else if (testName.includes("CT")) modality = "CT";
      else if (testName.includes("MRI")) modality = "MRI";
      else if (testName.includes("ECG")) modality = "ECG";

      setTestMeta({
        name: testName || "-",
        type: pt?.test?.testType || pt?.test?.domain || "-",
        modality
      });

      setAttachments([]);

      // ✅ Fetch templates if radiology
      if (testMeta.type?.toLowerCase() === "radiology" && user?.labId) {
        fetchLabTemplates(modality);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create test result",
        variant: "destructive",
      });
    }
  };

  // ✅ NEW: Fetch Lab Templates
  const fetchLabTemplates = async (modality: string) => {
    setTemplateLoading(true);
    try {
      const res = await apiClient.get(`/lab-templates/my?modality=${modality}`);
      setTemplates(res.data?.templates || []);
    } catch (error) {
      console.error("Failed to fetch templates", error);
      toast({
        title: "Error",
        description: "Could not load templates",
        variant: "destructive",
      });
    } finally {
      setTemplateLoading(false);
    }
  };

  // ✅ NEW: Handle Template Selection
  const handleTemplateSelect = async (templateId: string) => {
    if (!templateId) return;

    setSelectedTemplate(templateId);
    setTemplateLoading(true);

    try {
      const res = await apiClient.get(`/lab-templates/my/${templateId}`);
      const template = res.data?.template;

      if (template?.contentHtml) {
        setRemarks(template.contentHtml);
        toast({
          title: "✅ Template Loaded",
          description: `"${template.name}" loaded into editor`,
        });
        setActiveTab("write"); // Switch to write tab
      }
    } catch (error) {
      toast({
        title: "❌ Error",
        description: "Failed to load template content",
        variant: "destructive",
      });
    } finally {
      setTemplateLoading(false);
    }
  };

  // Upload attachments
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
      toast({
        title: "✅ Upload Successful",
        description: `${uploaded.length} file(s) uploaded`
      });
    } catch (err) {
      toast({
        title: "❌ Upload Failed",
        description: "Could not upload attachments",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  // Auto-check printed only
  useEffect(() => {
    if (
      isRadiology &&
      !isDoctor &&
      remarks.trim().length > 0 &&
      attachments.length === 0 &&
      !printedOnly
    ) {
      setPrintedOnly(true);
    }
  }, [remarks, attachments, printedOnly, isRadiology, isDoctor]);

  // Save validation
  const hasFilledParameters = parameters.some((p) => p.value && String(p.value).trim() !== "");
  const canSaveCulture =
    isCulture &&
    (remarks.trim().length > 0 || noInterpretationRequired || cultureData?.noGrowth);

  const canSavePathology =
    !isRadiology &&
    !isCulture &&
    hasFilledParameters &&
    (remarks.trim().length > 0 || noInterpretationRequired);

  const canSaveRadiology =
    isRadiology &&
    remarks.trim().length > 0 &&
    (attachments.length > 0 || printedOnly);

  const canSave =
    isRadiology
      ? canSaveRadiology
      : isCulture
        ? canSaveCulture
        : canSavePathology;

  // Save report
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

      await apiClient.patch(`/test-results/${testResultId}`, {
        findings: isRadiology ? remarks : undefined,
        doctorRemarks: !isRadiology ? remarks.trim() : undefined,
        noInterpretationRequired: !isRadiology ? noInterpretationRequired : undefined,
        //reportedBy: user?._id,
        attachments: isRadiology ? attachments : undefined,
        printedOnly: isRadiology ? printedOnly : undefined,
      });

      await apiClient.patch(`/patient-test/${patientTestId}/status`, {
        status: "approved",
        printedOnly: Boolean(printedOnly),
      });

      toast({
        title: "✅ Report Finalized",
        description: "Doctor's report saved successfully",
      });
    } catch (err) {
      toast({
        title: "❌ Error",
        description: "Failed to save report",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading report data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Doctor's Report</h1>
          <p className="text-muted-foreground">
            Complete clinical interpretation and recommendations
          </p>
        </div>
        <Badge variant="outline" className="bg-primary/10 text-primary font-medium px-3 py-1 text-sm">
          {testMeta.type}
        </Badge>
      </div>

      {/* Patient Information */}
      {patientInfo && (
        <Card className="overflow-hidden border-0 shadow-md">
          <div className="bg-gradient-to-r from-blue-500/90 to-teal-500/80 p-4 text-white">
            <CardTitle className="text-xl font-medium flex items-center gap-2">
              <User className="h-5 w-5" /> Patient Information
            </CardTitle>
          </div>
          <CardContent className="p-6 bg-gradient-to-b from-blue-50/30 to-card">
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
                <p className="font-medium">
                  {patientInfo?.gender
                    ? patientInfo.gender.charAt(0).toUpperCase() + patientInfo.gender.slice(1)
                    : "-"}
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Age</p>
                <p className="font-medium">{calculateAge(patientInfo?.dateOfBirth)}</p>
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

      {/* Culture Report */}
      {cultureData?.organisms?.length > 0 && (
        <CultureReportViewer cultureData={cultureData} />
      )}
      {/* Pathology Parameters Table */}
      {!isRadiology && !cultureData?.organisms?.length && parameters.length > 0 && (
        <Card className="shadow-md border-0">
          <div className="bg-gradient-to-r from-teal-500/90 to-green-500/80 p-4 text-white">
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
                    {/* <th className="text-left font-medium text-muted-foreground p-4">Remarks</th> */}
                  </tr>
                </thead>
                <tbody>
                  {parameters.map((p, i) => {
                    const isAbnormal = p.value && p.normalRange && !p.isNormal;
                    return (
                      <tr key={i} className={`border-b ${i % 2 === 0 ? 'bg-card' : 'bg-muted'} hover:bg-muted/50`}>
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

      {/* ✅ NEW: Template Selection for Radiology */}
      {isRadiology && templates.length > 0 && (
        <Card className="border-0 shadow-md">
          <div className="bg-gradient-to-r from-purple-500/90 to-pink-500/80 p-4 text-white">
            <CardTitle className="text-xl font-medium flex items-center gap-2">
              <FileEdit className="h-5 w-5" /> Report Templates
            </CardTitle>
            <p className="text-sm text-white/80 mt-1">
              Select a template to quickly start your report
            </p>
          </div>
          <CardContent className="p-6">
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "write" | "templates")}>
              <TabsList className="grid w-full max-w-md grid-cols-2">
                <TabsTrigger value="write" className="gap-2">
                  <FileText className="h-4 w-4" />
                  Write Report
                </TabsTrigger>
                <TabsTrigger value="templates" className="gap-2">
                  <Download className="h-4 w-4" />
                  Browse Templates ({templates.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="write" className="pt-4">
                {/* Template selector at top of editor */}
                <div className="mb-4">
                  <Label>Quick Template Select</Label>
                  <Select
                    value={selectedTemplate || undefined}
                    onValueChange={handleTemplateSelect}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a template to load..." />
                    </SelectTrigger>

                    <SelectContent>
                      {templates.map((template) => (
                        <SelectItem key={template._id} value={template._id}>
                          {template.name} ({template.modality})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                </div>
              </TabsContent>

              <TabsContent value="templates" className="pt-4">
                {templateLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mr-2" />
                    <span>Loading templates...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {templates.map((template) => (
                      <Card key={template._id} className="overflow-hidden border hover:border-primary transition-colors">
                        <div className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h4 className="font-medium">{template.name}</h4>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline" className="text-xs">
                                  {template.modality}
                                </Badge>
                                <Badge
                                  variant={template.status === "ACTIVE" ? "default" : "secondary"}
                                  className="text-xs"
                                >
                                  {template.status}
                                </Badge>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleTemplateSelect(template._id)}
                            >
                              Use Template
                            </Button>
                          </div>
                          <div className="mt-2 text-sm text-muted-foreground">
                            <div className="line-clamp-2">
                              {template.contentHtml?.replace(/<[^>]*>/g, '').substring(0, 150)}...
                            </div>
                          </div>
                          <div className="mt-3 text-xs text-gray-500">
                            Updated: {new Date(template.updatedAt).toLocaleDateString()}
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}

      {/* --------Check Box Pathology Report Approval */}

      {!isRadiology && (
        <div className="mt-4 p-3 bg-muted/40 border rounded-lg">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="noInterpretation"
              checked={noInterpretationRequired}
              onChange={(e) => {
                const checked = e.target.checked;
                setNoInterpretationRequired(checked);
                if (checked) setRemarks("");
              }}
              className="h-4 w-4"
            />
            <Label htmlFor="noInterpretation">
              Report Approved! No additional interpretation required .
            </Label>
          </div>
        </div>
      )}

      {/* Report Editor */}
      <Card className="border-0 shadow-md">
        <div className="bg-gradient-to-r from-blue-500/90 to-blue-600/70 p-4 text-white">
          <CardTitle className="text-xl font-medium">
            {isRadiology
              ? "Radiology Report"
              : isCulture
                ? "Culture  Interpretation"
                : "Doctor's Interpretation"}
          </CardTitle>
        </div>
        <CardContent className="p-6 space-y-6">
          {/* ✅ USING REUSABLE RichTextEditor */}
          <div>
            <Label className="mb-2 block">Report Content</Label>
            <RichTextEditor
              value={remarks}
              onChange={(value) => {
                setRemarks(value);
                if (value.trim().length > 0 && noInterpretationRequired) {
                  setNoInterpretationRequired(false);
                }
              }}
              readOnly={noInterpretationRequired}
              placeholder={
                isRadiology
                  ? "Write detailed radiology findings, impressions, and recommendations..."
                  : "Write clinical interpretation, findings, or advice..."
              }
              height="400px"
              showToolbar={true}
            />
          </div>

          {/* Radiology Attachments */}
          {isRadiology && (
            <div className="mt-6">
              <Label className="block font-medium mb-3">Scan Images & Files</Label>

              {/* File Upload */}
              {!isDoctor && (
                <div className="mb-4 p-4 border rounded-lg bg-muted/30">
                  <Label htmlFor="attachments" className="block mb-2">Upload New Scans</Label>
                  <div className="flex gap-3">
                    <Input
                      id="attachments"
                      type="file"
                      multiple
                      accept="image/*,.pdf"
                      onChange={handlePendingFilesChange}
                      className="flex-1"
                    />
                    <Button
                      onClick={handleUploadAttachments}
                      disabled={pendingFiles.length === 0 || uploading}
                    >
                      {uploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <UploadCloud className="h-4 w-4" />
                      )}
                      Upload
                    </Button>
                  </div>
                  {pendingFiles.length > 0 && (
                    <div className="mt-2 text-sm text-muted-foreground">
                      {pendingFiles.length} file(s) selected
                    </div>
                  )}
                </div>
              )}

              {/* Uploaded Attachments */}
              {attachments.length > 0 && (
                <div className="mt-4">
                  <h4 className="font-medium mb-2">Uploaded Files:</h4>
                  <div className="flex flex-wrap gap-3">
                    {attachments.map((a, idx) => (
                      <div key={idx} className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2 border">
                        {a.type === "pdf" ? (
                          <>
                            <FileText className="h-5 w-5 text-red-500" />
                            <span className="text-sm max-w-[200px] truncate">
                              {extractCleanFilename(a.url)}
                            </span>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6"
                              asChild
                            >
                              <a href={a.url} target="_blank" rel="noopener noreferrer">
                                <Eye className="h-4 w-4" />
                              </a>
                            </Button>
                          </>
                        ) : (
                          <>
                            <img
                              src={a.url}
                              alt={a.name || "attachment"}
                              className="h-10 w-10 object-cover rounded border"
                            />
                            <span className="text-sm max-w-[200px] truncate">
                              {extractCleanFilename(a.url)}
                            </span>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-6 w-6"
                              asChild
                            >
                              <a href={a.url} target="_blank" rel="noopener noreferrer">
                                <Eye className="h-4 w-4" />
                              </a>
                            </Button>
                          </>
                        )}
                        {!isDoctor && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6 text-destructive"
                            onClick={() => handleRemoveAttachment(idx)}
                          >
                            ×
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Printed Only Option */}
              {isRadiology && remarks.trim().length > 0 && attachments.length === 0 && !isDoctor && (
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="printedOnly"
                      checked={printedOnly}
                      onChange={(e) => setPrintedOnly(e.target.checked)}
                      className="h-4 w-4"
                    />
                    <Label htmlFor="printedOnly" className="text-yellow-800">
                      No scans uploaded. Scans provided in "Printed Form".
                    </Label>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Reported By */}
          <div className="pt-4 border-t">
            <Label className="block font-medium mb-2">Reported By</Label>
            <Input
              value={`${user?.name || ""} (${user?.role?.name || "User"})`}
              readOnly
              className="bg-muted"
            />
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end pt-4">
        <Button
          onClick={handleSave}
          disabled={isSaving || !canSave}
          className="px-8"
          size="lg"
        >
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" /> {isRadiology ? "Finalize Radiology Report" : "Save Doctor's Report"}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
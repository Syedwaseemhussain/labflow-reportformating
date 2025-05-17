import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { calculateAge } from "@/lib/utils";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useLabFormat } from "@/hooks/useLabFormat";
import { Loader2, Save, FileText, User, CalendarDays, Activity } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { Badge } from "@/components/ui/badge";

export default function WriteReportPage() {
  const { user } = useAuth();
  const { patientTestId } = useParams();
  const [patientInfo, setPatientInfo] = useState<any>(null);
  const [parameters, setParameters] = useState<any[]>([]);
  const [testMeta, setTestMeta] = useState<{ name: string; type: string }>({ name: "-", type: "-" });
  const [remarks, setRemarks] = useState("");
  const [visitDate, setVisitDate] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [testResultId, setTestResultId] = useState<string | null>(null);
  const { formatDate } = useLabFormat();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReportData = async () => {
      try {
        setLoading(true);
        const resultRes = await apiClient.get(`/test-results/by-patient-test/${patientTestId}`);
        const result = resultRes.data;

        const patientTest = result?.patientTest;

        setPatientInfo(patientTest?.patient || null);
        setParameters(result?.parameters || []);
        setRemarks(result?.doctorRemarks || "");
        setVisitDate(result?.createdAt || null);
        setTestResultId(result?._id || null);

        setTestMeta({
          name: patientTest?.test?.testName || "-",
          type: patientTest?.test?.testType || patientTest?.test?.domain || "-"
        });
      } catch (err: any) {
        if (err?.response?.status === 404) {
          console.warn("ℹ️ No result found. Creating one for Radiology...");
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
        } else {
          console.error("❌ Failed to fetch test result:", err);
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

      await apiClient.patch(`/test-results/${patientTestId}`, {
        doctorRemarks: remarks,
         reportedBy: user?._id, // ✅ This is required to populate Reported By

      });

      toast({
        title: "Success",
        description: "Doctor's remarks saved successfully",
      });
    } catch (err) {
      console.error("❌ Failed to save remarks:", err);
      toast({
        title: "Error",
        description: "Failed to save remarks",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-lg font-medium text-muted-foreground">Loading report data...</p>
        </div>
      </div>
    );
  }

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
                <p className="font-medium">{patientInfo?.gender || "-"}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Age</p>
                <p className="font-medium">{calculateAge(patientInfo?.dob)} years</p>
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

      {parameters.length > 0 ? (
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
                          {p.value} {p.unit}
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
      ) : (
        <Card className="border-0 shadow-md">
          <CardContent className="p-6 text-center">
            <div className="py-6 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No parameters available for this test result.</p>
              <p className="text-sm">This may be a radiology or other qualitative test.</p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-0 shadow-md">
        <div className="bg-gradient-to-r from-lab-blue/90 to-lab-blue/70 p-4 text-white">
          <CardTitle className="text-xl font-medium">Doctor's Interpretation</CardTitle>
        </div>
        <CardContent className="p-6 space-y-4">
          <div className="bg-card rounded-md border text-foreground">
            <ReactQuill
              value={remarks}
              onChange={setRemarks}
              theme="snow"
              placeholder="Write clinical interpretation, findings or advice..."
              modules={{
                toolbar: [
                  [{ header: [1, 2, false] }],
                  ["bold", "italic", "underline"],
                  [{ list: "ordered" }, { list: "bullet" }],
                  ["clean"]
                ]
              }}
              className="rounded-md min-h-[200px] bg-card text-foreground"
            />
          </div>

          <div className="mt-6 space-y-2">
            <label className="block font-medium text-sm">Reported By</label>
            <Input
              value={user?.name  || ""}
              readOnly
              className="bg-muted"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end pt-4">
        <Button
          onClick={handleSave}
          disabled={isSaving || !remarks.trim()}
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

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiClient } from "@/lib/api";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { calculateAge } from "@/lib/utils";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";
import { Input } from "@/components/ui/input";


export default function WriteReportPage() {
  const { patientTestId } = useParams();
  const [patientInfo, setPatientInfo] = useState<any>(null);
  const [parameters, setParameters] = useState<any[]>([]);
  const [testMeta, setTestMeta] = useState<{ name: string; type: string }>({ name: "-", type: "-" });
  const [remarks, setRemarks] = useState("");
  const [visitDate, setVisitDate] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [reportedBy, setReportedBy] = useState("");
  const [doctor, setDoctor] = useState<any>(null);



  useEffect(() => {
    const fetchReportData = async () => {
      try {
        const resultRes = await apiClient.get(`/test-results/by-patient-test/${patientTestId}`);
        const result = resultRes.data;

        const patientTest = result?.patientTest;

        setPatientInfo(patientTest?.patient || null);
        setParameters(result?.parameters || []);
        setRemarks(result?.doctorRemarks || "");
        setVisitDate(result?.createdAt || null);
        setDoctor(result?.reportedBy);
        setReportedBy(result?.reportedBy?.doctorName || ""); // if reportedBy is populated

        // ✅ Use patientTest.test instead of separate API call
        setTestMeta({
          name: patientTest?.test?.testName || "-",
          type: patientTest?.test?.testCategory || patientTest?.test?.domain || "-"
        });
      } catch (err) {
        console.error("❌ Failed to fetch test result:", err);
      }
    };

    if (patientTestId) fetchReportData();
  }, [patientTestId]);


  const handleSave = async () => {
    try {
      setIsSaving(true);
      await apiClient.patch(`/test-results/${patientTestId}`, {
        doctorRemarks: remarks,
        reportedBy: reportedBy
      });
      alert("✅ Doctor's remarks saved successfully.");
    } catch (err) {
      console.error("❌ Failed to save remarks:", err);
      alert("Failed to save remarks.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">Write Doctor's Report</h1>

      {/* 🧾 Patient Info */}
      {patientInfo && (
        <Card className="p-6 shadow-sm border space-y-1">
          <h2 className="text-lg font-semibold mb-2 border-b pb-1">Patient Information</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-y-2 text-sm">
            <p><strong>Patient ID:</strong> {patientInfo?.patientId || "-"}</p>
            <p><strong>Name:</strong> {patientInfo?.fullName || "-"}</p>
            <p><strong>Gender:</strong> {patientInfo?.gender || "-"}</p>
            <p><strong>Age:</strong> {calculateAge(patientInfo?.dob)}</p>
            <p><strong>Visit Date:</strong> {visitDate ? new Date(visitDate).toLocaleDateString() : "-"}</p>
          </div>
        </Card>
      )}

      {/* 🧪 Test Meta */}
      <Card className="p-4 bg-muted border">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <p><strong>Test Name:</strong> {testMeta.name}</p>
          <p><strong>Test Type:</strong> {testMeta.type}</p>
        </div>
      </Card>

      {/* 📊 Parameters Table */}
      <div className="border rounded p-4 bg-muted">
        <h1 className="text-lg font-semibold mb-3 border-b pb-1 text-center">
          Final Report
        </h1>

        {/* Table Headers */}
        <div className="grid grid-cols-4 gap-4 font-semibold text-sm mb-2 text-gray-600">
          <div>Parameter</div>
          <div>Result</div>
          <div>Normal Range</div>
          <div>Remarks</div>
        </div>

        <div className="space-y-2">
          {parameters.map((p, i) => (
            <div
              key={i}
              className="grid grid-cols-4 gap-4 bg-white p-2 rounded shadow-sm text-sm"
            >
              <div>{p.name}</div>
              <div>{p.value} {p.unit}</div>
              <div>{p.normalRange}</div>
              <div>{p.remarks}</div>
            </div>
          ))}
        </div>
      </div>


      {/* 🩺 Doctor's Remarks */}
     <div>
       <label className="block font-medium mb-1">Doctor's Remarks</label>
       <ReactQuill
         value={remarks}
         onChange={setRemarks}
         theme="snow"
         placeholder="Write clinical interpretation or advice..."
         modules={{
           toolbar: [
             [{ header: [1, 2, false] }],
             ["bold", "italic", "underline"],
             [{ list: "ordered" }, { list: "bullet" }],
             ["clean"]
           ]
         }}
         className="bg-white rounded-md"
       />
     </div>

      <div className="mt-6">
        <label className="block font-medium mb-1">Reported By (Doctor's Name)</label>
        <Input
          value={reportedBy}
          onChange={(e) => setReportedBy(e.target.value)}
          placeholder="e.g., Dr. Ayesha Khan"
        />
      </div>


      <div className="flex justify-end mt-4">

        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save Remarks"}
        </Button>
      </div>
    </div>
  );
}

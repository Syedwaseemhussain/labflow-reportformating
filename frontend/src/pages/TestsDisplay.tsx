import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { AddResultDialog } from "@/components/test-results/AddResultDialog"; // adjust path if needed
import { useNavigate } from "react-router-dom";
import { useLabFormat } from "@/hooks/useLabFormat";

export default function TestsDisplay() {
  const { toast } = useToast();
  const { token, user } = useAuth();
  const navigate = useNavigate();


  const [tests, setTests] = useState<any[]>([]);
  const [selectedTest, setSelectedTest] = useState<any>(null);
  const [isDialogOpen, setDialogOpen] = useState(false);
  const { formatDate } = useLabFormat();


  useEffect(() => {
    const fetchTests = async () => {
      try {
        if (!user?.labId || !token) return;

        const res = await apiClient.get(`/patient-test/by-lab?labId=${user.labId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const transformed = res.data.map((t: any) => ({
          _id: t._id,
          testId: t.test?._id,  // ✅ include actual LabTest ID
          testType: t.test?.domain ?? "pathology",
          name: t.test?.testName || t.testName || "-",
          patientName: t.patient?.fullName || "-",
          patientId: t.patient?._id || "",
          visitDate: t.visitDate,
          status: t.status || "pending",
          gender: t.patient?.gender || "male"
        }));


        setTests(transformed);
      } catch (err) {
        console.error("❌ Error fetching tests:", err);
        toast({ title: "Failed to load tests", variant: "destructive" });
      }
    };

    fetchTests();
  }, [token, user?.labId]);

  //const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString();


  const handleStartProcessing = async (testId: string) => {
    try {
      await apiClient.patch(`/patient-test/${testId}/status`, { status: "in-progress" }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setTests(prev => prev.map(t => t._id === testId ? { ...t, status: "in-progress" } : t));
      toast({ title: "Processing Started" });
    } catch (error) {
      console.error("❌ Failed to start processing:", error);
      toast({ title: "Failed to start", variant: "destructive" });
    }
  };


  const handleCompleteProcessing = async (test: any) => {
    try {
      await apiClient.patch(`/patient-test/${test._id}/status`, { status: "completed" }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setTests(prev => prev.map(t => t._id === test._id ? { ...t, status: "completed" } : t));
      setSelectedTest(test);
      setDialogOpen(true);
      toast({ title: "Test marked as completed. Enter result." });
    } catch (error) {
      console.error("❌ Failed to complete test:", error);
      toast({ title: "Failed to mark complete", variant: "destructive" });
    }
  };


  const handleSaveResult = async (rawParameters: ParameterEntry[]) => {
    try {
      const token = localStorage.getItem("labflow_token");
      const user = JSON.parse(localStorage.getItem("labflow_user") || "{}");

      const cleanedParams = rawParameters.map((p) => ({
        name: p.name,
        value: String(p.value).trim(),        // ✅ Ensures string
        unit: p.unit || "",
        normalRange: p.normalRange || "",
        remarks: p.remarks || ""
      }));

      const payload = {
        test: selectedTest?.testId,
        patientTest: selectedTest?._id,
        patient: selectedTest?.patientId,
        parameters: cleanedParams
      };

      console.log("📤 Payload to /test-results", payload); // Debug

      await apiClient.post("/test-results", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast({
        title: "Result Saved",
        description: "Successfully saved test results.",
      });

      setDialogOpen(false);
    } catch (error) {
      console.error("❌ Error saving result:", error);
      toast({
        title: "Failed to Save Result",
        description: "Please try again later.",
        variant: "destructive",
      });
    }
  };



  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Test Management</h1>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Test ID</TableHead>
              <TableHead>Test</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead>Visit Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  No tests assigned yet
                </TableCell>
              </TableRow>
            ) : (
              tests.map((test) => (
                <TableRow key={test._id}>
                  <TableCell className="font-mono text-xs">
                    {`Test-${test._id.slice(0, 4)}`}
                  </TableCell>
                  <TableCell>{test.name}</TableCell>
                  <TableCell>{test.patientName}</TableCell>
                  <TableCell>{formatDate(test.visitDate)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={
                      test.status === "completed" ? "bg-green-100 text-green-800 border-green-200" :
                      test.status === "in-progress" ? "bg-blue-100 text-blue-800 border-blue-200" :
                      "bg-yellow-100 text-yellow-800 border-yellow-200"
                    }>
                      {test.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="space-x-2">
                    {test.status === "pending" && (
                      <Button size="sm" onClick={() => handleStartProcessing(test._id)}>
                        Start Processing
                      </Button>
                    )}
                    {test.status === "in-progress" && (
                      <Button size="sm" onClick={() => handleCompleteProcessing(test)}>
                        Complete
                      </Button>
                    )}
                    {test.status === "completed" && (
                      <>
                        <Button size="sm" variant="secondary" onClick={() => {
                          setSelectedTest(test);
                          setDialogOpen(true);
                        }}>
                          View Entry
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate(`/test-results/report/${test._id}`)} // ✅ patientTest._id
                        >
                          Write Report
                        </Button>

                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <AddResultDialog
        test={
          selectedTest
            ? {
                id: selectedTest._id,           // PatientTest._id ✅
                labTestId: selectedTest.testId, // LabTest._id ✅
                patientName: selectedTest.patientName,
                testName: selectedTest.name,
                visitDate: selectedTest.visitDate,
                status: selectedTest.status,
                patientGender: selectedTest.gender
              }
            : null
        }
        open={isDialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleSaveResult}
      />
    </div>
  );
}

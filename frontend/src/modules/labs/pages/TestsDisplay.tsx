import { useState, useEffect } from "react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { AddResultDialog } from "@labs/components/test-results/AddResultDialog";
import { useNavigate } from "react-router-dom";
import { useLabFormat } from "@/hooks/useLabFormat";
import { Card, CardContent } from "@/components/ui/card";
import {
  Loader2, FileText, Activity, FlaskConical,
  FilePlus2, Eye, ClipboardList,
} from "lucide-react";
import dayjs from "dayjs";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import { useFilteredData } from "@/hooks/useFilteredData";

export default function TestsDisplay() {
  const { toast } = useToast();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const { formatDate } = useLabFormat();

  const [selectedTest, setSelectedTest] = useState<any>(null);
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [localTests, setLocalTests] = useState<any[]>([]);

  const [rangeOption, setRangeOption] = useState("7days");
  const [startDate, setStartDate] = useState(dayjs().subtract(6, 'day').format("YYYY-MM-DD"));
  const [endDate, setEndDate] = useState(dayjs().format("YYYY-MM-DD"));

  const { data: testsRaw, loading } = useFilteredData("/patient-test/by-lab", {
    labId: user?.labId,
    startDate,
    endDate,
  });

  useEffect(() => {
    if (testsRaw) {
      const mapped = (testsRaw || []).map((t: any) => ({
        _id: t._id,
        testId: t.test?._id,
        testType: (t.test?.testType || t.test?.domain) ?? "pathology",
        domain: t.test?.domain ?? "",
        name: t.test?.testName || t.testName || "-",
        patientName: t.patient?.fullName || "-",
        patientId: t.patient?._id || "",
        visitDate: t.visitDate,
        status: t.status || "pending",
        gender: t.patient?.gender || "male"
      })).sort((a, b) => {
        const timeA = new Date(parseInt(a._id.substring(0, 8), 16) * 1000);
        const timeB = new Date(parseInt(b._id.substring(0, 8), 16) * 1000);
        return timeB.getTime() - timeA.getTime();
      });
      setLocalTests(mapped);
    }
  }, [testsRaw]);

  const updateTestStatus = (id: string, newStatus: string) => {
    setLocalTests(prev => prev.map(t => t._id === id ? { ...t, status: newStatus } : t));
  };

  const handleRadiologyReport = async (test: any) => {
    try {
      await apiClient.patch(`/patient-test/${test._id}/status`, {
        status: "completed"
      }, { headers: { Authorization: `Bearer ${token}` } });

      await apiClient.post(`/test-results`, {
        test: test.testId,
        patient: test.patientId,
        patientTest: test._id,
        parameters: []
      }, { headers: { Authorization: `Bearer ${token}` } });

      updateTestStatus(test._id, "completed");
      navigate(`/test-results/report/${test._id}`);
    } catch (err) {
      toast({ title: "Radiology report setup failed", variant: "destructive" });
    }
  };

  const handleStartProcessing = async (testId: string) => {
    try {
      await apiClient.patch(`/patient-test/${testId}/status`, { status: "in-progress" }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      updateTestStatus(testId, "in-progress");
      toast({ title: "Marked as In-Progress" });
    } catch (err) {
      toast({ title: "Failed to start", variant: "destructive" });
    }
  };

  const handleCompleteProcessing = (test: any) => {
    // Do NOT mark as completed yet!
    setSelectedTest(test);
    setDialogOpen(true);
    // Status will be updated after saving in dialog's onSave!
  };


  const handleSaveResult = async (rawParameters: any[], attachments: any[] = []) => {
    // Pathology: parameters check
    if (selectedTest?.testType?.toLowerCase() !== "radiology") {
      if (!rawParameters.some(p => p.value && String(p.value).trim() !== "")) {
        toast({ title: "At least one parameter value is required.", variant: "destructive" });
        return;
      }
    }

    // Radiology: attachments check
    if (selectedTest?.testType?.toLowerCase() === "radiology") {
      if (!attachments || attachments.length === 0) {
        toast({ title: "At least one image or PDF is required.", variant: "destructive" });
        return;
      }
    }
    // For radiology, format attachments before sending
      let formattedAttachments = [];
      if (selectedTest?.testType?.toLowerCase() === "radiology") {
        formattedAttachments = attachments.map(f => ({
          url: f.url,
          type: f.type === 'application/pdf' || f.type === 'pdf' ? 'pdf' : 'image'
        }));
      }

    try {
      const payload = {
        test: selectedTest?.testId,
        patientTest: selectedTest?._id,
        patient: selectedTest?.patientId,
        ...(selectedTest?.testType?.toLowerCase() === "radiology"
          ? { attachments: formattedAttachments, parameters: [] }
          : {
              parameters: rawParameters.map((p) => ({
                name: p.name,
                value: String(p.value).trim(),
                unit: p.unit || "",
                normalRange: p.normalRange || "",
                remarks: p.remarks || ""
              }))
            }
        )
      };
        console.log("Payload before POST:", payload.attachments);
        console.log("Sending payload:", payload);
      await apiClient.post("/test-results", payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      await apiClient.patch(`/patient-test/${selectedTest._id}/status`, { status: "completed" }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      updateTestStatus(selectedTest?._id, "completed");

      toast({ title: "Result Saved" });
      setDialogOpen(false);
    } catch (err) {
      toast({ title: "Failed to Save Result", variant: "destructive" });
    }
  };



  const getBadgeStyles = (status: string) => {
    switch (status) {

      case "approved": return "bg-purple-100 text-purple-800 border-purple-200";
      case "completed": return "bg-green-100 text-green-800 border-green-200";
      case "in-progress": return "bg-blue-100 text-blue-800 border-blue-200";
      default: return "bg-yellow-100 text-yellow-800 border-yellow-200";
    }
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-lg text-muted-foreground ml-4">Loading tests...</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-end border-b pb-4 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold">Test Management</h1>
          <p className="text-muted-foreground">Manage and process patient test samples</p>
        </div>

        <div className="flex items-center gap-4">
          <Badge variant="outline" className="bg-primary/10 text-primary px-3 py-1 text-sm">
            {localTests.length} Tests
          </Badge>
          <DateRangeFilterBar
            rangeOption={rangeOption}
            setRangeOption={setRangeOption}
            startDate={startDate}
            setStartDate={setStartDate}
            endDate={endDate}
            setEndDate={setEndDate}
          />
        </div>
      </div>

      {/* Table */}
      <Card className="overflow-hidden border-0 shadow-md">
        <div className="bg-gradient-to-r from-lab-blue/90 to-lab-teal/80 p-4 text-white">
          <h2 className="text-xl font-medium flex items-center gap-2">
            <Activity className="h-5 w-5" /> Test Status Overview
          </h2>
        </div>

        {localTests.length === 0 ? (
          <CardContent className="p-8 text-center">
            <p className="text-sm text-muted-foreground">No tests available</p>
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Test ID</TableHead>
                  <TableHead>Test</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Visit Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {localTests.map((test, index) => (
                  <TableRow key={test._id} className={index % 2 === 0 ? "bg-card" : "bg-muted"}>
                    <TableCell className="font-mono text-xs">Test-{test._id.slice(0, 6)}</TableCell>
                    <TableCell className="font-medium">{test.name}</TableCell>
                    <TableCell>{test.patientName}</TableCell>
                    <TableCell>{formatDate(test.visitDate)}</TableCell>
                    <TableCell className="min-w-[160px]">
                      <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className={getBadgeStyles(test.status)}>
                        {test.status}
                      </Badge>
                      </div>
                    </TableCell>


                    <TableCell>
                      {/* PENDING: Show Start for both Pathology & Radiology */}
                      {test.status === "pending" ? (
                        <Button size="sm" onClick={() => handleStartProcessing(test._id)}>
                          Start
                        </Button>
                      ) : null}

                      {/* IN-PROGRESS: Show Complete for both, open dialog for entry */}
                      {test.status === "in-progress" ? (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedTest(test);
                            setDialogOpen(true);
                          }}
                        >
                          Complete
                        </Button>
                      ) : null}

                      {/* COMPLETED/APPROVED: Show View (dialog) & Write/View Report (page) */}
                      {["completed", "approved"].includes(test.status) ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => {
                              setSelectedTest(test);
                              setDialogOpen(true);
                            }}
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => navigate(`/test-results/report/${test._id}`)}
                          >
                            {test.status === "approved" ? "View Report" : "Write Report"}
                          </Button>
                        </div>
                      ) : null}
                    </TableCell>



                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <AddResultDialog
        test={selectedTest ? {
          id: selectedTest._id,
          labTestId: selectedTest.testId,
          patientId: selectedTest.patientId,
          patientName: selectedTest.patientName,
          testName: selectedTest.name,
          visitDate: selectedTest.visitDate,
          status: selectedTest.status,
          patientGender: selectedTest.gender,
          testType: selectedTest.testType
        } : null}
        open={isDialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleSaveResult}
      />
    </div>
  );
}

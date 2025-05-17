import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { AddResultDialog } from "@/components/test-results/AddResultDialog";
import { useNavigate } from "react-router-dom";
import { useLabFormat } from "@/hooks/useLabFormat";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, FileText, Activity, FlaskConical, FilePlus2, Eye, ClipboardList } from "lucide-react";

export default function TestsDisplay() {
  const { toast } = useToast();
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const [tests, setTests] = useState<any[]>([]);
  const [selectedTest, setSelectedTest] = useState<any>(null);
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { formatDate } = useLabFormat();

  useEffect(() => {
    const fetchTests = async () => {
      try {
        setLoading(true);
        if (!user?.labId || !token) return;

        const res = await apiClient.get(`/patient-test/by-lab?labId=${user.labId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const transformed = res.data.map((t: any) => ({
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
        }));

        // Sort by latest first using _id timestamp
        const sorted = transformed.sort((a, b) => {
          const timeA = new Date(parseInt(a._id.substring(0, 8), 16) * 1000);
          const timeB = new Date(parseInt(b._id.substring(0, 8), 16) * 1000);
          return timeB.getTime() - timeA.getTime();
        });

        setTests(sorted);
      } catch (err) {
        console.error("❌ Error fetching tests:", err);
        toast({ title: "Failed to load tests", variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };

    fetchTests();
  }, [token, user?.labId, toast]);

  const handleRadiologyReport = async (test: any) => {
    try {
      // Step 1: mark as completed
      await apiClient.patch(`/patient-test/${test._id}/status`, {
        status: "completed"
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Step 2: try to create test result
      await apiClient.post(`/test-results`, {
        test: test.testId,
        patient: test.patientId,
        patientTest: test._id,
        parameters: [] // Radiology → no values
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Step 3: navigate to report page
      navigate(`/test-results/report/${test._id}`);
    } catch (err) {
      console.error("❌ Failed to initialize Radiology result:", err);
      toast({ title: "Radiology report setup failed", variant: "destructive" });
    }
  };

  const handleStartProcessing = async (testId: string) => {
    try {
      await apiClient.patch(`/patient-test/${testId}/status`, { status: "in-progress" }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setTests(prev => prev.map(t => t._id === testId ? { ...t, status: "in-progress" } : t));
      toast({
        title: "Processing Started",
        description: "The test is now marked as in-progress"
      });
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
      toast({
        title: "Test Completed",
        description: "Please enter the test results"
      });
    } catch (error) {
      console.error("❌ Failed to complete test:", error);
      toast({ title: "Failed to mark complete", variant: "destructive" });
    }
  };

  const handleSaveResult = async (rawParameters: any[]) => {
    try {
      const cleanedParams = rawParameters.map((p) => ({
        name: p.name,
        value: String(p.value).trim(),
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

      console.log("📤 Payload to /test-results", payload);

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

  // Helper function for badge styling by status
  const getBadgeStyles = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "in-progress":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="flex flex-col items-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-lg font-medium text-muted-foreground">Loading tests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-center border-b pb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Test Management</h1>
          <p className="text-muted-foreground mt-1">
            Manage and process patient test samples
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <Badge variant="outline" className="bg-primary/10 text-primary">
            {tests.length} Tests
          </Badge>
        </div>
      </div>

      {/* Main Content */}
      <Card className="overflow-hidden border-0 shadow-md">
        <div className="bg-gradient-to-r from-lab-blue/90 to-lab-teal/80 p-4 text-foreground">
          <h2 className="text-xl font-medium flex items-center gap-2">
            <Activity className="h-5 w-5" /> Test Status Overview
          </h2>
        </div>

        {tests.length === 0 ? (
          <CardContent className="p-8 text-center">
            <div className="flex flex-col items-center justify-center space-y-3 py-8">
              <div className="rounded-full bg-muted p-3">
                <FlaskConical className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium">No Tests Assigned</h3>
              <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                There are currently no tests assigned to your lab. New tests will appear here when they're assigned.
              </p>
            </div>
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
                {tests.map((test, index) => {
                  const isRadiology = test.testType === "Radiology" || test.domain === "Radiology";
                  const isEven = index % 2 === 0;

                  return (
                    <TableRow
                      key={test._id}
                      className={`${isEven ? 'bg-card' : 'bg-muted'} hover:bg-muted/70 transition-colors`}
                    >
                      <TableCell className="font-mono text-xs">
                        {`Test-${test._id.slice(0, 6)}`}
                      </TableCell>
                      <TableCell className="font-medium">{test.name}</TableCell>
                      <TableCell>{test.patientName}</TableCell>
                      <TableCell>{formatDate(test.visitDate)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getBadgeStyles(test.status)}>
                          {test.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {isRadiology ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRadiologyReport(test)}
                            className="gap-1.5"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Write Report
                          </Button>
                        ) : (
                          <>
                            {test.status === "pending" && (
                              <Button
                                size="sm"
                                onClick={() => handleStartProcessing(test._id)}
                                className="gap-1.5"
                              >
                                <FlaskConical className="h-3.5 w-3.5" />
                                Start Processing
                              </Button>
                            )}
                            {test.status === "in-progress" && (
                              <Button
                                size="sm"
                                onClick={() => handleCompleteProcessing(test)}
                                className="gap-1.5"
                              >
                                <FilePlus2 className="h-3.5 w-3.5" />
                                Enter Test Values
                              </Button>
                            )}
                            {test.status === "completed" && (
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => {
                                    setSelectedTest(test);
                                    setDialogOpen(true);
                                  }}
                                  className="gap-1.5"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  View Entry
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => navigate(`/test-results/report/${test._id}`)}
                                  className="gap-1.5"
                                >
                                  <ClipboardList className="h-3.5 w-3.5" />
                                  Write Report
                                </Button>
                              </div>
                            )}
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      <AddResultDialog
        test={
          selectedTest
            ? {
                id: selectedTest._id,
                labTestId: selectedTest.testId,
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
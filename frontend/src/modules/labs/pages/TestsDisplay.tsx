import { useState, useEffect, useMemo } from "react";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { AddResultDialog } from "@labs/components/test-results/AddResultDialog";
import { TestPerformDialog } from "@labs/components/TestPerformDialog";

import { useNavigate } from "react-router-dom";
import { useLabFormat } from "@/hooks/useLabFormat";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, Activity } from "lucide-react";
import dayjs from "dayjs";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import { useFilteredData } from "@/hooks/useFilteredData";
import Pagination from "@/components/Pagination";
import { IfHasPermission } from "@/components/secure/IfHasPermission";


export default function TestsDisplay() {
  const { toast } = useToast();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const { formatDate, getFullCollectionDateTime } = useLabFormat();

  const [selectedTest, setSelectedTest] = useState<any>(null);
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [localTests, setLocalTests] = useState<any[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [rangeOption, setRangeOption] = useState("7days");
  const [startDate, setStartDate] = useState(dayjs().subtract(6, "day").format("YYYY-MM-DD"));
  const [endDate, setEndDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [performDialogOpen, setPerformDialogOpen] = useState(false);
  const [performTest, setPerformTest] = useState(null);

  const [sampleSearch, setSampleSearch] = useState("");

  const { data: testsRaw, total, loading } = useFilteredData("/patient-test/by-lab", {
    labId: user?.labId,
    startDate,
    endDate,
    page,
    pageSize,
    limit: pageSize,
    refreshKey,
  });

  // Memoize test transformation to prevent unnecessary recalculations
  const mappedTests = useMemo(() => {
    if (!Array.isArray(testsRaw)) return [];
    return testsRaw.map((test) => ({
      _id: test._id,
      testId: test.test?._id,
      testType: test.test?.testType || "pathology",
      name: test.test?.testName || "-",
      patientName: test.patient?.fullName || "-",
      patient: test.patient?._id || "",
      patientId: test.patient?.patientId || "",
      visitDate: test.visitDate,
      status: test.status,
      gender: test.patient?.gender || "male",
      sampleNumber: test.sampleNumber,
      collectionSpot: test.collectionSpot ?? "-",
      collectionDate: test.collectionDate ?? null,
      collectionTime: test.collectionTime ?? "",
    }))
      .filter(t => t._id)
      .sort((a, b) => {
        if (!a._id || !b._id) return 0;
        return (
          new Date(parseInt(b._id.substring(0, 8), 16) * 1000).getTime() -
          new Date(parseInt(a._id.substring(0, 8), 16) * 1000).getTime()
        );
      });
  }, [testsRaw]);


  //console.log("testsRaw==>", testsRaw);
  const filteredTests = useMemo(() => {
    if (!sampleSearch.trim()) return localTests;
    // Allow partial match, case-insensitive
    return localTests.filter(
      t => (t.sampleNumber || "")
        .toLowerCase()
        .includes(sampleSearch.trim().toLowerCase())
    );
  }, [sampleSearch, localTests]);


  // Sync mapped tests to local state only when they change
  useEffect(() => {
    setLocalTests(mappedTests);
  }, [mappedTests]);

  // Update test status in local state
  const updateTestStatus = (_id: string, newStatus: string) => {
    setLocalTests((prev) => prev.map((t) => (t._id === _id ? { ...t, status: newStatus } : t)));
  };

  const handleTestStarted = (testId) => {
    updateTestStatus(testId, "in-progress");
  };


  // Mark test as in-progress
  const handleStartProcessing = async (test: any) => {
    if (test.testType?.toLowerCase() === "pathology" || test.testType?.toLowerCase() === "radiology") {
      setPerformTest(test);
      setPerformDialogOpen(true);
    }
    else {
      try {
        await apiClient.patch(
          `/patient-test/${test._id}/status`,
          { status: "in-progress" },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        updateTestStatus(test._id, "in-progress");
        toast({ title: "Marked as In-Progress" });

      } catch (err) {
        toast({ title: "Failed to start", variant: "destructive" });
      }
    }
  };


  // Handle saving test results (both pathology and radiology)
  const handleSaveResult = async (rawParameters: any[], attachments: any[] = []) => {
    // Validate pathology parameters
    if (selectedTest?.testType?.toLowerCase() !== "radiology") {
      if (!rawParameters.some((p) => p.value && String(p.value).trim() !== "")) {
        toast({ title: "At least one parameter value is required.", variant: "destructive" });
        return;
      }
    }

    // Validate radiology attachments
    if (selectedTest?.testType?.toLowerCase() === "radiology") {
      if (!attachments || attachments.length === 0) {
        toast({ title: "At least one image or PDF is required.", variant: "destructive" });
        return;
      }
    }

    // Format radiology attachments
    let formattedAttachments = [];
    if (selectedTest?.testType?.toLowerCase() === "radiology") {
      formattedAttachments = attachments.map((f) => ({
        url: f.url,
        type: f.type === "application/pdf" || f.type === "pdf" ? "pdf" : "image",
      }));
    }

    try {
      // Prepare payload based on test type
      const payload = {
        test: selectedTest?.testId,
        patientTest: selectedTest?._id,
        patient: selectedTest?.patient,
        ...(selectedTest?.testType?.toLowerCase() === "radiology"
          ? { attachments: formattedAttachments, parameters: [] }
          : {
            parameters: rawParameters.map((p) => ({
              name: p.name,
              value: String(p.value).trim(),
              unit: p.unit || "",
              normalRange: p.normalRange || "",
              remarks: p.remarks || "",
            })),
          }),
      };

      // Save results to API
      await apiClient.post("/test-results", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Update test status to completed
      await apiClient.patch(
        `/patient-test/${selectedTest._id}/status`,
        { status: "completed" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setRefreshKey(prev => prev + 1);
      updateTestStatus(selectedTest?._id, "completed");


      toast({ title: "Result Saved" });
      setDialogOpen(false);
      setSelectedTest(null);
    } catch (err) {
      toast({ title: "Failed to Save Result", variant: "destructive" });
    }
  };

  // Get badge styles based on test status
  const getBadgeStyles = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "in-progress":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
    }
  };



  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-lg text-muted-foreground ml-4">Loading tests...</p>
      </div>
    );
  }

  return (
    <IfHasPermission permission="view_tests_results">
      <div className="p-6 space-y-8 animate-fade-in">
        {/* Header Section */}
        <div className="flex justify-between items-end border-b pb-4 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold">Test Management</h1>
            <p className="text-muted-foreground">Manage and process patient test samples</p>
          </div>

          <div className="flex items-center gap-4">
            {/* === Sample # Search Bar === */}
            <input
              type="text"
              value={sampleSearch}
              onChange={e => setSampleSearch(e.target.value)}
              placeholder="Search Sample #"
              className="ml-2 px-3 py-1 rounded border text-sm focus:outline-none focus:ring focus:border-primary"
              style={{ minWidth: 140 }}
            />
            <Badge variant="outline" className="bg-primary/10 text-primary px-3 py-1 text-sm">
              {total} Tests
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

        {/* Test Results Table */}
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
                    <TableHead>Sample ID</TableHead>
                    <TableHead>Test</TableHead>
                    <TableHead>Patient</TableHead>
                    {/* <TableHead>Sample #</TableHead> */}
                    <TableHead>Collection Spot</TableHead>
                    <TableHead>Collection Date/Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTests.map((test, index) => (
                    <TableRow key={test._id} className={index % 2 === 0 ? "bg-card" : "bg-muted"}>
                      <TableCell>
                        {test.sampleNumber
                          ? <span className="font-mono font-bold">{test.sampleNumber}</span>
                          : <span className="text-muted-foreground text-xs">Not Collected</span>}
                      </TableCell>
                      {/* <TableCell className="font-mono text-xs">Test-{test._id.slice(0, 6)}</TableCell> */}
                      <TableCell className="font-medium">{test.name}</TableCell>
                      <TableCell>{test.patientName}</TableCell>

                      <TableCell>
                        {test.collectionSpot || "-"}
                      </TableCell>
                      <TableCell>
                        {getFullCollectionDateTime(test.collectionDate, test.collectionTime)}
                      </TableCell>


                      <TableCell className="min-w-[160px]">
                        <Badge variant="outline" className={getBadgeStyles(test.status)}>
                          {test.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {/* Action buttons based on test status */}
                        {test.status === "pending" && (
                          <IfHasPermission permission="process_test">
                            <Button size="sm"
                              onClick={() => { handleStartProcessing(test) }}
                              disabled={test.testType?.toLowerCase() === "pathology" && !test.sampleNumber}
                              title={
                                test.testType?.toLowerCase() === "pathology" && !test.sampleNumber
                                  ? "Sample must be collected first"
                                  : ""
                              }
                            >
                              Start
                            </Button>
                          </IfHasPermission>
                        )}

                        {test.status === "in-progress" && (
                          <IfHasPermission permission="complete_test">
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedTest(test);
                                setDialogOpen(true);
                              }}
                            >
                              Complete
                            </Button>
                          </IfHasPermission>
                        )}

                        {["completed", "approved"].includes(test.status) && (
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
                            <IfHasPermission permission="write_report">
                              <Button

                                size="sm"
                                onClick={() => navigate(`/test-results/report/${test._id}`)}
                              >
                                {test.status === "approved" ? "View Report" : "Write Report"}
                              </Button>
                            </IfHasPermission>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>



        <TestPerformDialog
          open={performDialogOpen}
          onClose={() => setPerformDialogOpen(false)}
          test={performTest}
          onTestStarted={handleTestStarted}
        />


        {/* Add Result Dialog */}
        <AddResultDialog
          test={
            selectedTest
              ? {
                id: selectedTest._id,
                labTestId: selectedTest.testId,
                patient: selectedTest.patient,
                patientId: selectedTest.patient,
                patientName: selectedTest.patientName,
                testName: selectedTest.name,
                visitDate: selectedTest.visitDate,
                status: selectedTest.status,
                patientGender: selectedTest.gender,
                testType: selectedTest.testType,
              }
              : null
          }
          open={isDialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) setSelectedTest(null); 
          }}
          onSave={handleSaveResult}
        />


        {/* Pagination Controls */}
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>
    </IfHasPermission>
  );
}
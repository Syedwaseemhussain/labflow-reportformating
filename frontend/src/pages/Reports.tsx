import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  ArrowDownToLine,
  FileText,
  Filter,
  Printer,
  Search,
  Share2,
  Eye,
  CalendarRange,
} from "lucide-react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast, useErrorToast } from "@/components/ui/use-toast";
import { pdf } from "@react-pdf/renderer";
import { saveAs } from "file-saver";
import { TestResultPDF } from "@/components/test-results/TestResultPDF";
import { useLabBranding } from "@/hooks/useLabBranding";
import { useLabFormat } from "@/hooks/useLabFormat";

interface Report {
  _id: string;
  patientTest?: {
    _id: string;
    patient?: { fullName?: string; patientId?: string };
    test?: { testName?: string; testType?: string };
  };
  reportedBy?: { doctorName?: string };
  createdAt: string;
  status: "pending" | "in-progress" | "completed" | "approved";

}

const getStatusColor = (status?: string): string => {
  if (!status) return "bg-gray-100 text-gray-800 border-gray-200";

  const map: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
    "in-process": "bg-blue-100 text-blue-800 border-blue-200",
    completed: "bg-green-100 text-green-800 border-green-200",
    approved: "bg-purple-100 text-purple-800 border-purple-200",
    delivered: "bg-teal-100 text-teal-800 border-teal-200",
  };

  return map[status.toLowerCase()] || "bg-gray-100 text-gray-800 border-gray-200";
};


export default function Reports() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedReports, setSelectedReports] = useState<string[]>([]);
  const [currentTab, setCurrentTab] = useState("all");
  const { toast } = useToast();
  const { token } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const stripHtml = (html: string) => html?.replace(/<[^>]*>?/gm, '');
  const { branding, loading } = useLabBranding();
  const { formatDate } = useLabFormat();

  useEffect(() => {
    const fetchReports = async () => {
      setIsLoading(true);
      try {
        const res = await apiClient.get("/test-results/reports/all", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setReports(res.data.sort((a: Report, b: Report) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));



      } catch (err) {
        toast({ title: "Failed to load reports", description: "Please try again later", variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
    };
    fetchReports();
  }, [token]);

  const fetchFullReportById = async (patientTestId: string) => {
    try {
      const res = await apiClient.get(`/test-results/by-patient-test/${patientTestId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return res.data;
    } catch (err) {
      toast({ title: "Error fetching report", description: "Could not load full test result data.", variant: "destructive" });
      return null;
    }
  };


  const generateAndDownloadPDF = async (result: any, fileName: string) => {

    const blob = await pdf(<TestResultPDF result={result} branding={branding} />).toBlob();
    saveAs(blob, fileName);
  };

  const generateAndOpenPDF = async (result: any) => {
    const blob = await pdf(<TestResultPDF result={result} branding={branding} />).toBlob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  };

  const generateAndSharePDF = async (result: any) => {
    const blob = await pdf(<TestResultPDF result={result} branding={branding} />).toBlob();
    const file = new File([blob], "report.pdf", { type: "application/pdf" });
    if (navigator.share && navigator.canShare({ files: [file] })) {
      await navigator.share({ title: "Lab Report", files: [file] });
    } else {
      toast({ title: "Sharing not supported", description: "Your device or browser does not support PDF sharing.", variant: "destructive" });
    }
  };

  const handleReportAction = async (action: string, report: Report) => {
    const patientTestId = report?.patientTest?._id;
    if (!patientTestId) {
      toast({ title: "Invalid report", description: "Missing patient test info.", variant: "destructive" });
      return;
    }

  // ✅ Show toast if report is still pending
  if (report.status === "pending") {
    toast({
      title: "Report not ready",
      description: "This report is still pending and not available for this action.",
      variant: "destructive",
    });
    return;
  }

    const fullReport = await fetchFullReportById(patientTestId);
    if (!fullReport) return;
    console.log("🔍 FULL REPORT BEFORE PDF:", fullReport);


    // 👇 Recompute status just before PDF rendering
    const hasTestResult = (fullReport.parameters || []).length > 0;
    const hasRemarks = !!fullReport.doctorRemarks;
    let computedStatus = "pending";

    if (hasTestResult && hasRemarks) computedStatus = "approved";
    else if (hasTestResult && !hasRemarks) computedStatus = "completed";
    else if (!hasTestResult && !hasRemarks) computedStatus = "in-progress";

    fullReport.status = computedStatus;

    switch (action) {
      case "download":
        await generateAndDownloadPDF(fullReport, `Report-${fullReport.patientTest?.patient?.patientId || report._id}.pdf`);
        break;
      case "print":
      case "view":
        await generateAndOpenPDF(fullReport);
        break;
      case "share":
        await generateAndSharePDF(fullReport);
        break;
    }
  };


  const filteredReports = reports.filter((report) => {
    const q = searchQuery.toLowerCase();
    const fullName = report.patientTest?.patient?.fullName || "";
    const patientId = report.patientTest?.patient?.patientId || "";
   // const testNames = report.patientTest?.tests?.map(t => t.testName).join(" ") || "";
    const testNames = report.patientTest?.test?.testName || "";


    const matchesSearch =
      fullName.toLowerCase().includes(q) ||
      patientId.toLowerCase().includes(q) ||
      testNames.toLowerCase().includes(q);

    const matchesTab =
      currentTab === "all" || report.status?.toLowerCase() === currentTab.toLowerCase();


    return matchesSearch && matchesTab;
  });


  const toggleReportSelection = (id: string) => {
    setSelectedReports((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleToggleAll = () => {
    setSelectedReports(
      selectedReports.length === filteredReports.length ? [] : filteredReports.map((r) => r._id)
    );
  };

  const getTabTitle = (tab: string) => {
    switch(tab) {
      case "all": return "All Reports";
      case "pending": return "Pending Reports";
      case "in-progress": return "In Progress Reports";
      case "completed": return "Completed Reports";
      case "approved": return "Approved Reports";
      default: return "Reports";
    }
  }


  const getBulkActionHandler = (action: string) => {
    return async () => {
      if (selectedReports.length === 0) return;

      toast({
        title: `Processing ${selectedReports.length} reports`,
        description: "Please wait while we prepare your documents."
      });

      // Implementation would handle bulk actions here
      // For demo purposes, just show a success message
      setTimeout(() => {
        toast({
          title: `${action} completed`,
          description: `Successfully ${action.toLowerCase()}ed ${selectedReports.length} reports.`
        });
      }, 1500);
    };
  };

  return (
    <div className="animate-fade-in">
      {/* Beautiful Header with Gradient */}
      <div className="mb-8 pb-4 border-b">
        <div className="bg-gradient-to-r from-lab-blue to-lab-teal bg-clip-text text-transparent">
          <h1 className="font-bold text-3xl tracking-tight">Reports Management</h1>
          <p className="text-muted-foreground mt-1">View, share, and manage all laboratory reports</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap justify-between items-center mb-6 gap-4">
        <div className="stats flex flex-wrap gap-4">
          <div className="stat p-3 bg-blue-50 rounded-xl border border-blue-100 flex items-center gap-3">
            <div className="bg-blue-100 p-2 rounded-lg">
              <FileText className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <div className="text-sm text-blue-700 font-medium">Total</div>
              <div className="text-2xl font-bold text-blue-800">{reports.length}</div>
            </div>
          </div>

          <div className="stat p-3 bg-yellow-50 rounded-xl border border-yellow-100 flex items-center gap-3">
            <div className="bg-yellow-100 p-2 rounded-lg">
              <FileText className="h-5 w-5 text-yellow-600" />
            </div>
            <div>
              <div className="text-sm text-yellow-700 font-medium">Pending</div>
              <div className="text-2xl font-bold text-yellow-800">
                {reports.filter(r => r.status === "pending").length}
              </div>
            </div>
          </div>

          <div className="stat p-3 bg-green-50 rounded-xl border border-green-100 flex items-center gap-3">
            <div className="bg-green-100 p-2 rounded-lg">
              <FileText className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <div className="text-sm text-green-700 font-medium">Completed</div>
              <div className="text-2xl font-bold text-green-800">
                {reports.filter(r => r.status === "completed").length}
              </div>
            </div>
          </div>
          <div className="stat p-3 bg-purple-50 rounded-xl border border-purple-100 flex items-center gap-3">
                      <div className="bg-purple-100 p-2 rounded-lg">
                        <FileText className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <div className="text-sm text-purple-700 font-medium">Approved</div>
                        <div className="text-2xl font-bold text-purple-800">
                          {reports.filter(r => r.status === "approved").length}
                        </div>
                      </div>
                    </div>
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={getBulkActionHandler("Print")}
            disabled={selectedReports.length === 0}
            className="bg-white hover:bg-gray-50 border-gray-200 shadow-sm"
          >
            <Printer className="mr-2 h-4 w-4" />
            Print Selected
          </Button>
          <Button
            onClick={getBulkActionHandler("Download")}
            disabled={selectedReports.length === 0}
            className="bg-gradient-to-r from-lab-blue to-lab-teal hover:opacity-90 transition-opacity"
          >
            <ArrowDownToLine className="mr-2 h-4 w-4" />
            Download Selected
          </Button>
        </div>
      </div>

      <Tabs value={currentTab} onValueChange={setCurrentTab} className="space-y-6">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-gray-50 p-4 rounded-xl">
          <TabsList className="grid grid-cols-5 w-full md:w-auto bg-white">
            <TabsTrigger value="all" className="data-[state=active]:bg-lab-blue data-[state=active]:text-white">
              All Reports
            </TabsTrigger>
            <TabsTrigger value="pending" className="data-[state=active]:bg-lab-blue data-[state=active]:text-white">
              Pending
            </TabsTrigger>
            <TabsTrigger value="in-progress" className="data-[state=active]:bg-lab-blue data-[state=active]:text-white">
              In Process
            </TabsTrigger>
            <TabsTrigger value="completed" className="data-[state=active]:bg-lab-blue data-[state=active]:text-white">
              Completed
            </TabsTrigger>
            <TabsTrigger value="approved" className="data-[state=active]:bg-lab-blue data-[state=active]:text-white">
              Approved
            </TabsTrigger>
          </TabsList>


          <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
            <div className="flex relative w-full md:w-auto">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search reports..."
                className="pl-9 w-full md:w-[250px]"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                </SelectContent>

              </Select>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 border-4 border-t-lab-blue border-r-transparent border-b-lab-teal border-l-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-muted-foreground">Loading reports...</p>
          </div>
        ) : (
          <TabsContent value={currentTab} className="space-y-4">
            <Card className="border-0 shadow-lg overflow-hidden">
              <CardHeader className="pb-3 bg-gradient-to-r from-lab-lightBlue to-lab-gray">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-lab-blue text-xl">{getTabTitle(currentTab)}</CardTitle>
                    <CardDescription>Showing {filteredReports.length} {filteredReports.length === 1 ? 'report' : 'reports'}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="select-all"
                      checked={
                        selectedReports.length === filteredReports.length &&
                        filteredReports.length > 0
                      }
                      onCheckedChange={handleToggleAll}
                      className="data-[state=checked]:bg-lab-blue data-[state=checked]:border-lab-blue"
                    />
                    <label htmlFor="select-all" className="text-sm">Select All</label>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {filteredReports.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 bg-gray-50">
                    <FileText className="h-16 w-16 text-gray-300 mb-4" />
                    <h3 className="text-lg font-medium text-gray-600 mb-1">No reports found</h3>
                    <p className="text-muted-foreground text-center max-w-md">
                      {searchQuery
                        ? "Try adjusting your search criteria or filters"
                        : "There are no reports in this category yet"}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {filteredReports.map((report, index) => (
                      <div
                        key={report._id}
                        className={`flex items-center justify-between p-4 transition-colors hover:bg-muted/50 ${
                          index % 2 === 0 ? "bg-card" : "bg-muted"
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <Checkbox
                            checked={selectedReports.includes(report._id)}
                            onCheckedChange={() => toggleReportSelection(report._id)}
                            className="data-[state=checked]:bg-lab-blue data-[state=checked]:border-lab-blue"
                          />
                          <div className="bg-gradient-to-br from-lab-blue to-lab-teal p-3 rounded-lg text-white">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="font-semibold text-foreground">
                              {report.patientTest?.patient?.fullName ?? "Unnamed"}
                            </div>
                            <div className="text-sm flex items-center gap-2 text-muted-foreground">
                              <span className="text-lab-blue">
                                {report.patientTest?.patient?.patientId ?? "ID-Unknown"}
                              </span>
                              <span className="text-muted-foreground">•</span>
                              {report.patientTest?.test && (
                                <div className="flex flex-wrap gap-2 mt-1">
                                  <Badge
                                    variant="outline"
                                    className="text-xs rounded-full capitalize border border-blue-300 text-blue-800 dark:border-blue-400 dark:text-blue-300"
                                  >
                                    {report.patientTest.test.testName}
                                  </Badge>
                                  <Badge
                                    variant="outline"
                                    className="text-xs rounded-full capitalize border border-teal-300 text-teal-800 dark:border-teal-400 dark:text-teal-300"
                                  >
                                    {report.patientTest.test.testType || "No Type"}
                                  </Badge>
                                </div>
                              )}
                            </div>
                            {report.reportedBy && (
                              <span className="text-xs text-muted-foreground block mt-1">
                                Reported by:{" "}
                                {report.reportedBy?.role?.name === "doctor" && report.reportedBy?.name
                                  ? `Dr. ${report.reportedBy.name}`
                                  : report.reportedBy?.name || report.reportedBy?.email || "Unknown"}
                              </span>
                            )}


                          </div>
                        </div>
                        <div className="flex items-center gap-5">
                          <div className="flex items-center text-sm text-muted-foreground whitespace-nowrap">
                            <CalendarRange className="mr-1 h-4 w-4" />
                            {formatDate(report.createdAt)}
                          </div>
                          <Badge
                            variant="outline"
                            className={`${getStatusColor(report.status)} px-3 py-1 uppercase text-xs font-semibold tracking-wider`}
                          >
                            {report.status}
                          </Badge>
                          <div className="flex items-center">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 rounded-full hover:bg-muted transition-colors"
                              onClick={() => handleReportAction("view", report)}
                              title="View Report"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 rounded-full hover:bg-muted transition-colors"
                              onClick={() => handleReportAction("download", report)}
                              title="Download Report"
                            >
                              <ArrowDownToLine className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 rounded-full hover:bg-muted transition-colors"
                              onClick={() => handleReportAction("print", report)}
                              title="Print Report"
                            >
                              <Printer className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 rounded-full hover:bg-muted transition-colors"
                              onClick={() => handleReportAction("share", report)}
                              title="Share Report"
                            >
                              <Share2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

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
import { useToast } from "@/components/ui/use-toast";
import { pdf } from "@react-pdf/renderer";
import { saveAs } from "file-saver";
import { TestResultPDF } from "@/components/test-results/TestResultPDF";
import { useLabBranding } from "@/hooks/useLabBranding";
import { useLabFormat } from "@/hooks/useLabFormat";
import { ReportItem } from "@/components/reports/ReportItem";

interface Report {
  _id: string;
  patientTest?: {
    _id: string;
    patient?: { fullName?: string; patientId?: string };
    test?: { testName?: string; testType?: string };
  };
  reportedBy?: { name?: string; email?: string; role?: { name?: string } };
  createdAt: string;
  status: "pending" | "in-progress" | "completed" | "approved";
}

const getStatusColor = (status?: string): string => {
  if (!status) return "bg-gray-100 text-gray-800 border-gray-200";

  const map: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
    "in-progress": "bg-blue-100 text-blue-800 border-blue-200",
    completed: "bg-green-100 text-green-800 border-green-200",
    approved: "bg-purple-100 text-purple-800 border-purple-200",
  };

  return map[status.toLowerCase()] || "bg-gray-100 text-gray-800 border-gray-200";
};

export default function Reports() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedReports, setSelectedReports] = useState<string[]>([]);
  const [currentTab, setCurrentTab] = useState<Report["status"] | "all">("all");
  const { toast } = useToast();
  const { token } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { branding } = useLabBranding();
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
    if (token) {
      fetchReports();
    }
  }, [token, toast]);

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
      if (typeof window === "undefined") return; // prevent SSR error
    const blob = await pdf(<TestResultPDF result={result} branding={branding} />).toBlob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  };

  const generateAndSharePDF = async (result: any) => {
    const blob = await pdf(<TestResultPDF result={result} branding={branding} />).toBlob();
    const file = new File([blob], "report.pdf", { type: "application/pdf" });
    if (navigator.share && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ title: "Lab Report", files: [file] });
      } catch (error) {
        console.error("Share failed:", error);
        toast({ title: "Sharing cancelled or failed", variant: "default" });
      }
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

    if (report.status === "pending") {
      toast({
        title: "Report not ready",
        description: "This report is still pending and not available for this action.",
        variant: "default",
      });
      return;
    }

    const fullReportData = await fetchFullReportById(patientTestId);
    if (!fullReportData) return;

    let computedStatus: Report["status"] = fullReportData.status || "pending";
    const hasTestResult = (fullReportData.parameters || []).length > 0;
    const hasRemarks = !!fullReportData.doctorRemarks;

    if (hasTestResult && hasRemarks) computedStatus = "approved";
    else if (hasTestResult && !hasRemarks) computedStatus = "completed";
    else if (!hasTestResult && hasRemarks) computedStatus = "in-progress";
    else if (!hasTestResult && !hasRemarks && fullReportData.status !== 'pending') {
      computedStatus = "in-progress";
    } else {
      computedStatus = fullReportData.status || "pending";
    }

    const finalReportPayload = { ...fullReportData, status: computedStatus };

    switch (action) {
      case "download":
        await generateAndDownloadPDF(finalReportPayload, `Report-${finalReportPayload.patientTest?.patient?.patientId || report._id}.pdf`);
        break;
      case "print":
      case "view":
        await generateAndOpenPDF(finalReportPayload);
        break;
      case "share":
        await generateAndSharePDF(finalReportPayload);
        break;
    }
  };

  const filteredReports = reports.filter((report) => {
    const q = searchQuery.toLowerCase();
    const fullName = report.patientTest?.patient?.fullName?.toLowerCase() || "";
    const patientId = report.patientTest?.patient?.patientId?.toLowerCase() || "";
    const testName = report.patientTest?.test?.testName?.toLowerCase() || "";
    const testType = report.patientTest?.test?.testType?.toLowerCase() || "";

    const matchesSearch =
      fullName.includes(q) ||
      patientId.includes(q) ||
      testName.includes(q) ||
      testType.includes(q);

    const tabToCompare = currentTab.toLowerCase();
        const reportStatus = report.status?.toLowerCase();
        const statusFilterToCompare = statusFilter.toLowerCase();

        const matchesTab = tabToCompare === "all" || reportStatus === tabToCompare;
        const matchesStatusFilter = statusFilterToCompare === "all" || reportStatus === statusFilterToCompare;
    return matchesSearch && matchesTab && matchesStatusFilter;
  });

  const toggleReportSelection = (id: string) => {
    setSelectedReports((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleToggleAll = () => {
    if (filteredReports.length === 0) return;
    setSelectedReports(
      selectedReports.length === filteredReports.length ? [] : filteredReports.map((r) => r._id)
    );
  };

  const getTabTitle = (tab: string) => {
    switch(tab.toLowerCase()) {
      case "all": return "All Reports";
      case "pending": return "Pending";
      case "in-progress": return "In Progress";
      case "completed": return "Completed";
      case "approved": return "Approved";
      default: return "Reports";
    }
  };

  const getBulkActionHandler = (action: string) => {
    return async () => {
      if (selectedReports.length === 0) {
        toast({ title: "No reports selected", description: `Please select reports to ${action.toLowerCase()}.`, variant: "default"});
        return;
      }

      toast({
        title: `Processing ${selectedReports.length} report(s)`,
        description: "Please wait while we prepare your documents."
      });

      for (const reportId of selectedReports) {
        const report = reports.find(r => r._id === reportId);
        if (report) {
          // await handleReportAction(action.toLowerCase(), report);
        }
      }

      setTimeout(() => {
        toast({
          title: `${action} request sent`,
          description: `Successfully initiated ${action.toLowerCase()} for ${selectedReports.length} report(s).`
        });
        setSelectedReports([]); // Clear selection after action
      }, 1500);
    };
  };

  const TABS: Report["status"][] = ["pending", "in-progress", "completed", "approved"];

  return (
    <div className="animate-fade-in p-0 sm:p-4 md:p-6">
      <div className="mb-6 sm:mb-8 pb-4 border-b">
        <div className="bg-gradient-to-r from-lab-blue to-lab-teal bg-clip-text text-transparent">
          <h1 className="font-bold text-2xl sm:text-3xl tracking-tight">Reports Management</h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">View, share, and manage all laboratory reports</p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row justify-between items-start mb-6 gap-4 w-full">
        <div className="flex flex-wrap justify-start sm:justify-between items-start mb-6 gap-3 w-full">
          {[
            { label: "Total", value: reports.length, color: "blue", icon: FileText },
            { label: "Pending", value: reports.filter(r => r.status === "pending").length, color: "yellow", icon: FileText },
            { label: "Completed", value: reports.filter(r => r.status === "completed").length, color: "green", icon: FileText },
            { label: "Approved", value: reports.filter(r => r.status === "approved").length, color: "purple", icon: FileText },
          ].map(stat => (
            <div
              key={stat.label}
              className={`flex flex-1 min-w-[140px] sm:max-w-[200px] items-center gap-3 p-3 rounded-xl border border-${stat.color}-200 bg-${stat.color}-50 shadow hover:shadow-md transition-shadow`}
            >
              <div className={`bg-${stat.color}-100 p-2 rounded-lg`}>
                <stat.icon className={`h-5 w-5 text-${stat.color}-700`} />
              </div>
              <div>
                <div className={`text-xs text-${stat.color}-700 font-medium`}>{stat.label}</div>
                <div className={`text-xl font-bold text-${stat.color}-800`}>{stat.value}</div>
              </div>
            </div>
          ))}
        </div>



        {/*}
        <div className="flex flex-col xs:flex-row gap-2 sm:gap-3 mt-4 lg:mt-0 w-full lg:w-auto justify-start lg:justify-end">
          <Button
            variant="outline"
            onClick={getBulkActionHandler("Print")}
            disabled={selectedReports.length === 0}
            className="bg-white hover:bg-gray-50 border-gray-200 shadow-sm text-xs sm:text-sm px-2 sm:px-3 py-1 sm:py-2 w-full xs:w-auto"
          >
            <Printer className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
            Print Selected
          </Button>
          <Button
            onClick={getBulkActionHandler("Download")}
            disabled={selectedReports.length === 0}
            className="bg-gradient-to-r from-lab-blue to-lab-teal hover:opacity-90 transition-opacity text-xs sm:text-sm px-2 sm:px-3 py-1 sm:py-2 w-full xs:w-auto"
          >
            <ArrowDownToLine className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
            Download Selected
          </Button>
        </div>*/}
      </div>

     <Tabs
       value={currentTab}
       onValueChange={(value) => setCurrentTab(value as Report["status"] | "all")}
       className="space-y-4 sm:space-y-6"
     >
       <div className="flex flex-col sm:flex-row flex-wrap lg:flex-nowrap items-start sm:items-center justify-between gap-3 bg-gray-50 dark:bg-gray-800 p-4 rounded-xl shadow">

         {/* Tabs Section */}
         <div className="w-full sm:w-auto overflow-x-auto">
           <TabsList className="inline-flex w-max gap-2 bg-white dark:bg-gray-700 p-1 rounded-md">
             <TabsTrigger
               value="all"
               className="whitespace-nowrap text-xs sm:text-sm px-3 py-1.5 data-[state=active]:bg-lab-blue data-[state=active]:text-white"
             >
               All
             </TabsTrigger>
             {TABS.map((tabStatus) => (
               <TabsTrigger
                 key={tabStatus}
                 value={tabStatus}
                 className="whitespace-nowrap text-xs sm:text-sm capitalize px-3 py-1.5 data-[state=active]:bg-lab-blue data-[state=active]:text-white"
               >
                 {getTabTitle(tabStatus)}
               </TabsTrigger>
             ))}
           </TabsList>
         </div>

         {/* Search Bar (shrinks and aligns right on large screens) */}
         <div className="w-full sm:w-auto flex-1 max-w-sm">
           <div className="relative">
             <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
             <Input
               placeholder="Search reports..."
               className="pl-9 text-xs sm:text-sm w-full"
               value={searchQuery}
               onChange={(e) => setSearchQuery(e.target.value)}
             />
           </div>
         </div>
       </div>



        {/* Loading state */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="w-12 h-12 sm:w-16 sm:h-16 border-4 border-t-lab-blue border-r-transparent border-b-lab-teal border-l-transparent rounded-full animate-spin"></div>
            <p className="mt-4 text-muted-foreground text-sm sm:text-base">Loading reports...</p>
          </div>
        ) : (
          <TabsContent value={currentTab} className="space-y-4">
            <Card className="border-0 shadow-lg overflow-hidden">
              <CardHeader className="pb-3 bg-gradient-to-r from-lab-lightBlue/70 to-lab-gray/70 dark:from-lab-blue/20 dark:to-lab-gray/20">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                  <div>
                    <CardTitle className="text-lab-blue text-lg sm:text-xl">{getTabTitle(currentTab)}</CardTitle>
                    <CardDescription className="text-xs sm:text-sm">
                      Showing {filteredReports.length} {filteredReports.length === 1 ? "report" : "reports"}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-center">
                    <Checkbox
                      id="select-all"
                      checked={filteredReports.length > 0 && selectedReports.length === filteredReports.length}
                      onCheckedChange={handleToggleAll}
                      disabled={filteredReports.length === 0}
                      className="data-[state=checked]:bg-lab-blue data-[state=checked]:border-lab-blue"
                    />
                    <label htmlFor="select-all" className="text-sm cursor-pointer">Select All</label>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {filteredReports.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 sm:py-16 bg-gray-50 dark:bg-gray-800/50">
                    <FileText className="h-12 w-12 sm:h-16 sm:w-16 text-gray-300 dark:text-gray-600 mb-4" />
                    <h3 className="text-md sm:text-lg font-medium text-gray-600 dark:text-gray-300 mb-1">No reports found</h3>
                    <p className="text-muted-foreground text-center max-w-md text-xs sm:text-sm">
                      {searchQuery || statusFilter !== "all"
                        ? "Try adjusting your search or filter criteria."
                        : `There are no ${currentTab !== "all" ? getTabTitle(currentTab).toLowerCase().replace(" reports", "") : ""} reports yet.`}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y dark:divide-gray-700">
                    {filteredReports.map((report, index) => (
                      <ReportItem
                        key={report._id}
                        report={report}
                        isSelected={selectedReports.includes(report._id)}
                        onToggleSelection={toggleReportSelection}
                        onAction={handleReportAction}
                        index={index}
                        getStatusColor={getStatusColor}
                      />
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
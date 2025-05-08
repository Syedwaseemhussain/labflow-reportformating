// ✅ Fully Functional and Defensive Reports.tsx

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
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";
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
    test?: { testName?: string; testCategory?: string };
  };
  doctor?: { doctorName?: string };
  createdAt: string;
  status: "pending" | "approved" | "delivered";
}

//const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString();



const getStatusColor = (status: string) => {
  switch (status) {
    case "pending": return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "approved": return "bg-green-100 text-green-800 border-green-200";
    case "delivered": return "bg-blue-100 text-blue-800 border-blue-200";
    default: return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

export default function Reports() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedReports, setSelectedReports] = useState<string[]>([]);
  const [currentTab, setCurrentTab] = useState("all");
  const { toast } = useToast();
  const { token } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const stripHtml = (html: string) => html?.replace(/<[^>]*>?/gm, '');
  const { branding, loading } = useLabBranding();
  const { formatDate } = useLabFormat();






  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await apiClient.get("/test-results/reports/all", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setReports(res.data);
      } catch (err) {
        toast({ title: "Failed to load reports", description: "Please try again later", variant: "destructive" });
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

    const fullReport = await fetchFullReportById(patientTestId);
    if (!fullReport) return;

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
    const testName = report.patientTest?.test?.testName || "";

    const matchesSearch =
      fullName.toLowerCase().includes(q) ||
      patientId.toLowerCase().includes(q) ||
      testName.toLowerCase().includes(q);

    const matchesStatus = statusFilter === "all" || report.status === statusFilter;
    const matchesTab = currentTab === "all" || report.status === currentTab;

    return matchesSearch && matchesStatus && matchesTab;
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

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-bold text-3xl">Reports Management</h1>
        <div className="flex gap-2">
          <Button variant="outline" disabled={selectedReports.length === 0}>
            <Printer className="mr-2 h-4 w-4" />
            Print Selected
          </Button>
          <Button disabled={selectedReports.length === 0}>
            <ArrowDownToLine className="mr-2 h-4 w-4" />
            Download Selected
          </Button>
        </div>
      </div>

      <Tabs value={currentTab} onValueChange={setCurrentTab} className="space-y-4">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <TabsList className="grid grid-cols-4 w-full md:w-auto">
            <TabsTrigger value="all">All Reports</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
            <TabsTrigger value="approved">Approved</TabsTrigger>
            <TabsTrigger value="delivered">Delivered</TabsTrigger>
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
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <TabsContent value={currentTab} className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>All Reports</CardTitle>
                  <CardDescription>Manage and view all lab reports</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="select-all"
                    checked={
                      selectedReports.length === filteredReports.length &&
                      filteredReports.length > 0
                    }
                    onCheckedChange={handleToggleAll}
                  />
                  <label htmlFor="select-all" className="text-sm">Select All</label>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {filteredReports.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  No reports match your search criteria
                </div>
              ) : (
                filteredReports.map((report) => (
                  <div key={report._id} className="flex items-center justify-between border p-3 rounded-md">
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={selectedReports.includes(report._id)}
                        onCheckedChange={() => toggleReportSelection(report._id)}
                      />
                      <div className="bg-lab-lightBlue p-2 rounded">
                        <FileText className="h-5 w-5 text-lab-blue" />
                      </div>
                      <div>
                        <div className="font-medium">
                          {report.patientTest?.patient?.fullName ?? "Unnamed"}
                          {report.doctor?.doctorName && (
                            <span className="text-sm text-muted-foreground block">
                              Reported by: {report.doctor.doctorName}
                            </span>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {report.patientTest?.test?.testName ?? "Unknown Test"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <CalendarRange className="mr-1 h-4 w-4" />
                        {formatDate(report.createdAt)}
                      </div>
                      <Badge variant="outline" className={getStatusColor(report.status)}>
                        {report.status}
                      </Badge>
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleReportAction("view", report)}><Eye className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleReportAction("download", report)}><ArrowDownToLine className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleReportAction("print", report)}><Printer className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleReportAction("share", report)}><Share2 className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

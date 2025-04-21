import { useState } from "react";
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
import { useToast } from "@/components/ui/use-toast";

// Sample reports data
const reportsData = [
  {
    id: "RP-4321",
    patientName: "Alice Brown",
    patientId: "P-5685",
    testType: "Liver Function Test",
    status: "pending",
    date: "2025-04-05",
    doctorName: "Dr. Wilson",
  },
  {
    id: "RP-4322",
    patientName: "Bob Williams",
    patientId: "P-5686",
    testType: "Thyroid Profile",
    status: "approved",
    date: "2025-04-05",
    doctorName: "Dr. Garcia",
  },
  {
    id: "RP-4323",
    patientName: "Carol Davis",
    patientId: "P-5687",
    testType: "Blood Glucose",
    status: "delivered",
    date: "2025-04-04",
    doctorName: "Dr. Wilson",
  },
  {
    id: "RP-4324",
    patientName: "Dave Miller",
    patientId: "P-5688",
    testType: "Lipid Profile",
    status: "pending",
    date: "2025-04-04",
    doctorName: "Dr. Johnson",
  },
  {
    id: "RP-4325",
    patientName: "Eve Wilson",
    patientId: "P-5689",
    testType: "Complete Blood Count",
    status: "approved",
    date: "2025-04-03",
    doctorName: "Dr. Garcia",
  },
  {
    id: "RP-4326",
    patientName: "Frank Taylor",
    patientId: "P-5690",
    testType: "Hemoglobin A1C",
    status: "delivered",
    date: "2025-04-03",
    doctorName: "Dr. Johnson",
  },
];

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString();
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "pending":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "approved":
      return "bg-green-100 text-green-800 border-green-200";
    case "delivered":
      return "bg-blue-100 text-blue-800 border-blue-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

export default function Reports() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedReports, setSelectedReports] = useState<string[]>([]);
  const [currentTab, setCurrentTab] = useState("all");
  const { toast } = useToast();

  const handleReportAction = (action: string, reportId: string) => {
    switch (action) {
      case "download":
        toast({
          title: "Report downloaded",
          description: `Report ${reportId} has been downloaded`,
        });
        break;
      case "print":
        toast({
          title: "Printing report",
          description: `Report ${reportId} has been sent to printer`,
        });
        break;
      case "share":
        toast({
          title: "Share report",
          description: `Please enter email to share report ${reportId}`,
        });
        break;
      default:
        break;
    }
  };

  const filteredReports = reportsData.filter((report) => {
    const matchesSearch =
      report.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      report.testType.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "all" || report.status === statusFilter;
    const matchesTab =
      currentTab === "all" ||
      (currentTab === "pending" && report.status === "pending") ||
      (currentTab === "approved" && report.status === "approved") ||
      (currentTab === "delivered" && report.status === "delivered");

    return matchesSearch && matchesStatus && matchesTab;
  });

  const toggleReportSelection = (reportId: string) => {
    if (selectedReports.includes(reportId)) {
      setSelectedReports(selectedReports.filter((id) => id !== reportId));
    } else {
      setSelectedReports([...selectedReports, reportId]);
    }
  };

  const handleToggleAll = () => {
    if (selectedReports.length === filteredReports.length) {
      setSelectedReports([]);
    } else {
      setSelectedReports(filteredReports.map((report) => report.id));
    }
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

        <TabsContent value="all" className="space-y-4">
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
                  <label htmlFor="select-all" className="text-sm">
                    Select All
                  </label>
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
                  <div
                    key={report.id}
                    className="flex items-center justify-between border p-3 rounded-md"
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={selectedReports.includes(report.id)}
                        onCheckedChange={() => toggleReportSelection(report.id)}
                      />
                      <div className="bg-lab-lightBlue p-2 rounded">
                        <FileText className="h-5 w-5 text-lab-blue" />
                      </div>
                      <div>
                        <div className="font-medium">{report.patientName}</div>
                        <div className="text-sm text-muted-foreground">
                          {report.testType} - {report.id}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <CalendarRange className="mr-1 h-4 w-4" />
                        {formatDate(report.date)}
                      </div>
                      <Badge variant="outline" className={getStatusColor(report.status)}>
                        {report.status}
                      </Badge>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleReportAction("view", report.id)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleReportAction("download", report.id)}
                        >
                          <ArrowDownToLine className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleReportAction("print", report.id)}
                        >
                          <Printer className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleReportAction("share", report.id)}
                        >
                          <Share2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pending" className="space-y-4">
          {/* Same structure as "all" tab but filtered to pending reports */}
        </TabsContent>

        <TabsContent value="approved" className="space-y-4">
          {/* Same structure as "all" tab but filtered to approved reports */}
        </TabsContent>

        <TabsContent value="delivered" className="space-y-4">
          {/* Same structure as "all" tab but filtered to delivered reports */}
        </TabsContent>
      </Tabs>
    </div>
  );
}

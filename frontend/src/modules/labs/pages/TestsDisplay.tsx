import React, { Fragment, useEffect, useMemo, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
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
import {
  Activity,
  ChevronDown,
  ChevronRight,
  Search,
  Filter,
  RefreshCw,
  Play,
  CheckCircle,
  FileText,
  Eye,
  Clock,
  AlertCircle,
  Users,
  TestTube2,
  MapPin,
} from "lucide-react";
import dayjs from "dayjs";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import Pagination from "@/components/Pagination";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { useLocation } from "react-router-dom";

// ---- Types ----
type TestStatus = "pending" | "in-progress" | "completed" | "approved";
interface TestRecord {
  _id: string;
  testId: string;
  testType: string;
  name: string;
  patientName: string;
  patient: string;
  patientId: string;
  visitDate?: string;
  status: TestStatus;
  gender: "male" | "female" | string;
  sampleNumber?: string;
  collectionSpot?: string;
  collectionDate?: string | null;
  collectionTime?: string;
  referenceId?: string;
}

// ---- Status Styles ----
const STATUS_CONFIG: Record<
  TestStatus,
  { icon: any; color: string; label: string }
> = {
  approved: {
    icon: CheckCircle,
    color:
      "bg-purple-100 text-purple-700 border border-purple-200 px-2 py-0.5 rounded-full",
    label: "Approved",
  },
  completed: {
    icon: CheckCircle,
    color:
      "bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full",
    label: "Completed",
  },
  "in-progress": {
    icon: Clock,
    color:
      "bg-blue-100 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-full",
    label: "In Progress",
  },
  pending: {
    icon: AlertCircle,
    color:
      "bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full",
    label: "Pending",
  },
};

// ---- Helpers ----
function useDebounce(value: string, delay = 400) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function TestsDisplay() {
  const { toast } = useToast();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { getFullCollectionDateTime, formatDate, inventoryEnabled,
    sampleCollectionEnabled, } = useLabFormat();

  // --- State ---
  const [selectedTest, setSelectedTest] = useState<TestRecord | null>(null);
  const [isDialogOpen, setDialogOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const urlParams = new URLSearchParams(location.search);
  const [rangeOption, setRangeOption] = useState(() => {
    return urlParams.get('rangeOption') || "today";
  });
  const [startDate, setStartDate] = useState(() => {
    return urlParams.get('startDate') || dayjs().startOf("day").format("YYYY-MM-DD");
  });
  const [endDate, setEndDate] = useState(() => {
    return urlParams.get('endDate') || dayjs().endOf("day").format("YYYY-MM-DD");
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [performDialogOpen, setPerformDialogOpen] = useState(false);
  const [performTest, setPerformTest] = useState<TestRecord | null>(null);
  const [sampleSearch, setSampleSearch] = useState("");
  const debouncedSearchTerm = useDebounce(sampleSearch, 400);
  const [statusFilter, setStatusFilter] = useState<TestStatus | "all">("all");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [tests, setTests] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);


  // ✅ AUTO-FILTER FROM URL PARAMETERS
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const patientId = urlParams.get('patientId');
    const referenceId = urlParams.get('referenceId');
    const patientName = urlParams.get('patientName');

    // ✅ REFERENCE ID  PRIORITY Basis
    if (referenceId) {
      setSampleSearch(referenceId);
    }

    // ✅ AGAR REFERENCE ID NAHI HAI TO PATIENT ID SE FILTER
    else if (patientId) {
      setSampleSearch(patientId);
    }
    // ✅ LAST OPTION PATIENT NAME
    else if (patientName) {
      setSampleSearch(patientName); // ✅ Auto-fill search box
    }

    // ✅ Agar specific filters chahiye to yahan apply kar sakte hain
    if (patientId || referenceId) {
      console.log('🔍 Additional filters:', { patientId, referenceId });
    }
  }, [location.search]);


  // Grouping toggle
  const [groupBy, setGroupBy] = useState<"sample" | "patient">(() => {
    const saved = localStorage.getItem("test-display-groupby");
    return (saved as "sample" | "patient") || "sample";
  });
  useEffect(() => {
    localStorage.setItem("test-display-groupby", groupBy);
  }, [groupBy]);

  // Expand/Collapse state for groups
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const toggleExpand = (key: string) =>
    setExpandedGroups((prev) =>
      prev.includes(key)
        ? prev.filter((s) => s !== key)
        : [...prev, key]
    );

  // ---- API ----
  // TestsDisplay.tsx - API call update karein
  useEffect(() => {
    setLoading(true);

    const urlParams = new URLSearchParams(location.search);
    const patientId = urlParams.get('patientId');
    const referenceId = urlParams.get('referenceId');
    const patientName = urlParams.get('patientName');

    apiClient
      .get("/patient-test/by-lab", {
        params: {
          labId: user?.labId,
          page,
          limit: pageSize,
          startDate,
          endDate,
          status: statusFilter !== "all" ? statusFilter : undefined,
          search: debouncedSearchTerm.trim() || undefined,
          // ✅ URL se aaye filters add karein
          patientId: patientId || undefined,
          referenceId: referenceId || undefined,
          patientName: patientName || undefined,
        },
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setTests(res.data.data || []);
        setTotal(res.data.total || 0);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [debouncedSearchTerm, statusFilter, page, pageSize, startDate, endDate, refreshKey, token, location.search]);

  // Map API → TestRecord
  const mappedTests = useMemo<TestRecord[]>(() => {
    return Array.isArray(tests)
      ? tests
        .map(
          (t: any): TestRecord => ({
            _id: t._id,
            testId: t.test?._id,
            testType: t.test?.testType || "pathology",
            name: t.test?.testName || "-",
            patientName: t.patient?.fullName || "-",
            patient: t.patient?._id || "",
            patientId: t.patient?.patientId || "",
            visitDate: t.visitDate,
            status: t.status as TestStatus,
            gender: t.patient?.gender || "male",
            sampleNumber: t.sampleNumber,
            collectionSpot: t.collectionSpot ?? "-",
            collectionDate: t.collectionDate ?? null,
            collectionTime: t.collectionTime ?? "",
            referenceId: t.referenceId || null,
          })
        )
        .filter((t) => t._id)
        .sort((a, b) => {
          const ta =
            new Date(parseInt(a._id.substring(0, 8), 16) * 1000).getTime();
          const tb =
            new Date(parseInt(b._id.substring(0, 8), 16) * 1000).getTime();
          return tb - ta;
        })
      : [];
  }, [tests]);

  // Grouping
  const groupedTests = useMemo(() => {
    if (groupBy === "patient") {
      // only patient grouping
      const groups: Record<string, TestRecord[]> = {};
      mappedTests.forEach((test) => {
        const key = test.patientId || test.patient;
        if (!groups[key]) groups[key] = [];
        groups[key].push(test);
      });
      return groups;
    }
    // ✅ no grouping for sample mode → har ek row as single group
    return mappedTests.reduce((acc, test) => {
      acc[test._id] = [test]; // ek test = ek row
      return acc;
    }, {} as Record<string, TestRecord[]>);
  }, [mappedTests, groupBy]);


  // Refresh
  const handleManualRefresh = () => {
    setIsRefreshing(true);
    setRefreshKey((p) => p + 1);
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  // Status update
  const updateTestStatus = (_id: string, newStatus: TestStatus) => {
    setTests((prev) =>
      prev.map((t: any) => (t._id === _id ? { ...t, status: newStatus } : t))
    );
  };

  const handleTestStarted = (id: string) => updateTestStatus(id, "in-progress");

  const handleStartProcessing = (t: TestRecord) => {
    if (sampleCollectionEnabled && t.testType?.toLowerCase() === "pathology" && !t.sampleNumber) {
      toast({
        title: "Sample must be collected first",
        variant: "destructive",
      });
      return;
    }
    setPerformTest(t);
    //if (inventoryEnabled)
    { setPerformDialogOpen(true); }
  };

  const renderActions = (t: TestRecord) => {
    switch (t.status) {
      case "pending":
        const isDisabled = sampleCollectionEnabled && !t.sampleNumber; // agar sample collect nahi hua
        return (
          <IfHasPermission permission="process_test">
            <Button
              size="sm"
              onClick={() => !isDisabled && handleStartProcessing(t)}
              disabled={isDisabled}
              className={`transition ${isDisabled
                ? "bg-blue-200 text-white cursor-not-allowed"
                : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
            >
              <Play className="h-4 w-4 mr-1" /> Start
            </Button>
          </IfHasPermission>
        );
      case "in-progress":
        return (
          <IfHasPermission permission="complete_test">
            <Button
              size="sm"
              onClick={() => {
                setSelectedTest(t);
                setDialogOpen(true);
              }}
              className="bg-emerald-600 text-white hover:bg-emerald-700 transition"
            >
              <CheckCircle className="h-4 w-4 mr-1" /> Enter Result
            </Button>
          </IfHasPermission>
        );
      case "completed":
      case "approved":
        return (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedTest(t);
                setDialogOpen(true);
              }}
            >
              <Eye className="h-4 w-4 mr-1" /> View
            </Button>
            <IfHasPermission permission="write_report">
              <Button
                size="sm"
                onClick={() => navigate(`/test-results/report/${t._id}`)}
              // className="bg-purple-600 text-white hover:bg-purple-700 transition"
              >
                <FileText className="h-4 w-4 mr-1" />{" "}
                {t.status === "approved" ? "View Report" : "Write Report"}
              </Button>
            </IfHasPermission>
          </div>
        );
      default:
        return null;
    }
  };

  // Save result
  const handleSaveResult = async (rawParams: any[], attachments: any[] = []) => {
    if (selectedTest?.testType?.toLowerCase() !== "radiology") {
      if (!rawParams.some((p) => p.value && String(p.value).trim() !== "")) {
        toast({
          title: "At least one parameter value is required.",
          variant: "destructive",
        });
        return;
      }
    }
    if (
      selectedTest?.testType?.toLowerCase() === "radiology" &&
      (!attachments || attachments.length === 0)
    ) {
      toast({
        title: "At least one image or PDF is required.",
        variant: "destructive",
      });
      return;
    }

    let formattedAttachments: { url: string; type: "pdf" | "image" }[] = [];
    if (selectedTest?.testType?.toLowerCase() === "radiology") {
      formattedAttachments = attachments.map((f: any) => ({
        url: f.url,
        type:
          f.type === "application/pdf" || f.type === "pdf" ? "pdf" : "image",
      }));
    }

    try {
      const payload =
        selectedTest?.testType?.toLowerCase() === "radiology"
          ? {
            test: selectedTest.testId,
            patientTest: selectedTest._id,
            patient: selectedTest.patient,
            attachments: formattedAttachments,
            parameters: [],
          }
          : {
            test: selectedTest?.testId,
            patientTest: selectedTest?._id,
            patient: selectedTest?.patient,
            parameters: rawParams.map((p) => ({
              name: p.name,
              value: String(p.value).trim(),
              unit: p.unit || "",
              normalRange: p.normalRange || "",
              remarks: p.remarks || "",
            })),
          };

      await apiClient.post("/test-results", payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await apiClient.patch(
        `/patient-test/${selectedTest!._id}/status`,
        { status: "completed" },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setRefreshKey((p) => p + 1);
      updateTestStatus(selectedTest!._id, "completed");
      toast({ title: "Result saved successfully" });
      setDialogOpen(false);
      setSelectedTest(null);
    } catch {
      toast({ title: "Failed to save result", variant: "destructive" });
    }
  };

  // ---- UI ----
  return (
    <IfHasPermission permission="view_tests_results">
      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center flex-wrap gap-4 border-b pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Test Management
            </h1>
            <p className="text-sm text-slate-500">
              Manage and process patient test samples
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-primary/10 px-3 py-1">
              {total} Tests
            </Badge>
            <Button
              size="sm"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              variant="outline"
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""
                  }`}
              />
              Refresh
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search sample, patient, test..."
                value={sampleSearch}
                onChange={(e) => setSampleSearch(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(v: TestStatus | "all") =>
                setStatusFilter(v)
              }
            >
              <SelectTrigger className="w-40">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
              </SelectContent>
            </Select>
            <DateRangeFilterBar
              rangeOption={rangeOption}
              setRangeOption={setRangeOption}
              startDate={startDate}
              setStartDate={setStartDate}
              endDate={endDate}
              setEndDate={setEndDate}
              labTimezone={user?.labTimezone || "Asia/Karachi"}
            />
            <div className="flex bg-slate-100 rounded-lg p-1">
              <Button
                size="sm"
                variant={groupBy === "sample" ? "default" : "ghost"}
                onClick={() => setGroupBy("sample")}
              >
                <TestTube2 className="h-4 w-4 mr-1" />
                Sample
              </Button>
              <Button
                size="sm"
                variant={groupBy === "patient" ? "default" : "ghost"}
                onClick={() => setGroupBy("patient")}
              >
                <Users className="h-4 w-4 mr-1" />
                Patient
              </Button>
            </div>
          </div>
        </Card>

        {/* Table */}
        <Card className="overflow-hidden shadow-md">
          <div className="bg-gradient-to-r from-lab-blue to-lab-teal p-4 text-white flex items-center gap-2">
            <Activity className="h-5 w-5" />
            <span>Test Status Overview</span>
            {sampleSearch && (
              <span className="ml-2 text-sm opacity-90">
                Searching "{sampleSearch}"
              </span>
            )}
          </div>

          {mappedTests.length === 0 ? (
            <CardContent className="p-12 text-center">
              <div className="mx-auto w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
                <Activity className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No tests found</h3>
              <p className="text-muted-foreground mb-4">
                {sampleSearch || statusFilter !== "all"
                  ? "Try adjusting your filters"
                  : "No tests available for this date range"}
              </p>
              {(sampleSearch || statusFilter !== "all") && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSampleSearch("");
                    setStatusFilter("all");
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </CardContent>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>
                    {groupBy === "sample" ? "Sample ID" : "Patient"}
                  </TableHead>
                  <TableHead>Test</TableHead>
                  {sampleCollectionEnabled && (
                    <>
                      <TableHead>Collection Spot</TableHead>
                      <TableHead>Date/Time</TableHead>
                    </>
                  )}
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[220px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.entries(groupedTests).map(([key, group]) => {
                  const first = group[0];
                  const open = expandedGroups.includes(key);

                  // ✅ single row
                  if (group.length === 1) {
                    const cfg = STATUS_CONFIG[first.status];
                    return (
                      <TableRow key={first._id} className="hover:bg-muted/40">

                        <TableCell>
                          {groupBy === "patient" ? (
                            <div>
                              <div className="font-medium">{first.patientName}</div>
                              <div className="text-xs text-muted-foreground">
                                {first.patientId}
                              </div>
                              {/* ✅ REFERENCE ID ADD KAREIN */}
                              {first.referenceId && (
                                <div className="mt-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    // TestsDisplay.tsx mein ReferenceId click handler update karein
                                    onClick={() => {
                                      if (first.status === "completed" || first.status === "approved") {
                                        // ✅ ALL TIME DATE RANGE SET KAREIN
                                        const params = new URLSearchParams({
                                          referenceId: first.referenceId,
                                          patientId: first.patientId,
                                          patientName: first.patientName,
                                          rangeOption: "all", // ✅ ALL TIME
                                          startDate: dayjs().subtract(1, 'year').format("YYYY-MM-DD"), // ✅ 1 YEAR BACK
                                          endDate: dayjs().add(1, 'day').format("YYYY-MM-DD") // ✅ TOMORROW
                                        });

                                        navigate(`/reports?${params.toString()}`);
                                      } else {
                                        toast({
                                          title: "Report not available",
                                          description: `Test is ${first.status}. Report will be available after completion.`,
                                          variant: "destructive"
                                        });
                                      }
                                    }}
                                    className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-50 to-indigo-50 text-purple-500 text-xs font-semibold border border-purple-200/60 hover:from-purple-100 hover:to-indigo-100 hover:border-purple-300 hover:shadow-sm transition-all duration-200 shadow-xs"
                                  >
                                    <FileText className="h-3 w-3 mr-1" />
                                    Ref: {first.referenceId}
                                    {!(first.status === "completed" || first.status === "approved") && (
                                      <span className="ml-1 text-xs">({first.status})</span>
                                    )}
                                  </Button>
                                </div>
                              )}
                              {sampleCollectionEnabled && (
                                <div className="mt-1">
                                  <span className="px-2 py-0.5 text-xs rounded bg-blue-50 text-blue-700 border border-blue-200">
                                    Sample: {first.sampleNumber || "Not Collected"}
                                  </span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div>
                              {sampleCollectionEnabled && (
                                <div className="font-medium">
                                  {first.sampleNumber || "Not Collected"}
                                </div>
                              )}
                              <div className="text-xs text-muted-foreground">
                                Patient: {first.patientName}
                              </div>
                              {/* ✅ REFERENCE ID ADD KAREIN */}
                              {first.referenceId && (
                                <div className="mt-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    // TestsDisplay.tsx mein ReferenceId click handler update karein
                                    onClick={() => {
                                      if (first.status === "completed" || first.status === "approved") {
                                        // ✅ ALL TIME DATE RANGE SET KAREIN
                                        const params = new URLSearchParams({
                                          referenceId: first.referenceId,
                                          patientId: first.patientId,
                                          patientName: first.patientName,
                                          rangeOption: "all", // ✅ ALL TIME
                                          startDate: dayjs().subtract(1, 'year').format("YYYY-MM-DD"), // ✅ 1 YEAR BACK
                                          endDate: dayjs().add(1, 'day').format("YYYY-MM-DD") // ✅ TOMORROW
                                        });

                                        navigate(`/reports?${params.toString()}`);
                                      } else {
                                        toast({
                                          title: "Report not available",
                                          description: `Test is ${first.status}. Report will be available after completion.`,
                                          variant: "destructive"
                                        });
                                      }
                                    }}
                                    className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-50 to-indigo-50 text-purple-500 text-xs font-semibold border border-purple-200/60 hover:from-purple-100 hover:to-indigo-100 hover:border-purple-300 hover:shadow-sm transition-all duration-200 shadow-xs"
                                  >
                                    <FileText className="h-3 w-3 mr-1" />
                                    Ref: {first.referenceId}
                                  </Button>
                                </div>
                              )}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>{first.name}</TableCell>
                        {sampleCollectionEnabled && (
                          <>
                            <TableCell>
                              <MapPin className="h-4 w-4 inline mr-1 text-slate-400" />
                              {first.collectionSpot || "-"}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="text-sm font-medium text-slate-700">
                                  {first.collectionDate ? formatDate(first.collectionDate) : "-"}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {((first.collectionTime))}
                                </span>
                              </div>
                            </TableCell>
                          </>
                        )}
                        <TableCell>
                          <Badge className={cfg.color}>
                            <cfg.icon className="h-3 w-3 mr-1" />
                            {cfg.label}
                          </Badge>
                        </TableCell>
                        <TableCell>{renderActions(first)}</TableCell>
                      </TableRow>
                    );
                  }

                  // ✅ grouped rows
                  return (
                    <Fragment key={key}>
                      <TableRow className="bg-muted/20">
                        <TableCell colSpan={6}>
                          <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" onClick={() => toggleExpand(key)}>
                              {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </Button>
                            {groupBy === "patient" ? (
                              <div>
                                <div className="font-medium">{first.patientName}</div>
                                <div className="text-xs text-muted-foreground">{first.patientId}</div>
                                <div className="text-xs text-muted-foreground">{group.length} tests</div>
                                {/* ✅ REFERENCE ID HEADER - CLICKABLE */}
                                {first.referenceId && (
                                  <div className="mt-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      // TestsDisplay.tsx mein ReferenceId click handler update karein
                                      onClick={() => {
                                        if (first.status === "completed" || first.status === "approved") {
                                          // ✅ ALL TIME DATE RANGE SET KAREIN
                                          const params = new URLSearchParams({
                                            referenceId: first.referenceId,
                                            patientId: first.patientId,
                                            patientName: first.patientName,
                                            rangeOption: "all", // ✅ ALL TIME
                                            startDate: dayjs().subtract(1, 'year').format("YYYY-MM-DD"), // ✅ 1 YEAR BACK
                                            endDate: dayjs().add(1, 'day').format("YYYY-MM-DD") // ✅ TOMORROW
                                          });

                                          navigate(`/reports?${params.toString()}`);
                                        } else {
                                          toast({
                                            title: "Report not available",
                                            description: `Test is ${first.status}. Report will be available after completion.`,
                                            variant: "destructive"
                                          });
                                        }
                                      }}
                                      className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-50 to-indigo-50 text-purple-500 text-xs font-semibold border border-purple-200/60 hover:from-purple-100 hover:to-indigo-100 hover:border-purple-300 hover:shadow-sm transition-all duration-200 shadow-xs"
                                    >
                                      <FileText className="h-3 w-3 mr-1" />
                                      Ref: {first.referenceId}
                                    </Button>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div>
                                {sampleCollectionEnabled && (
                                  <div className="font-medium">{first.sampleNumber || "Not Collected"}</div>
                                )}
                                <div className="text-xs text-muted-foreground">{group.length} tests</div>
                                {/* ✅ SAMPLE GROUPING HEADER MEIN BHI REFERENCE ID */}
                                {first.referenceId && (
                                  <div className="mt-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      // TestsDisplay.tsx mein ReferenceId click handler update karein
                                      onClick={() => {
                                        if (first.status === "completed" || first.status === "approved") {
                                          // ✅ ALL TIME DATE RANGE SET KAREIN
                                          const params = new URLSearchParams({
                                            referenceId: first.referenceId,
                                            patientId: first.patientId,
                                            patientName: first.patientName,
                                            rangeOption: "all", // ✅ ALL TIME
                                            startDate: dayjs().subtract(1, 'year').format("YYYY-MM-DD"), // ✅ 1 YEAR BACK
                                            endDate: dayjs().add(1, 'day').format("YYYY-MM-DD") // ✅ TOMORROW
                                          });

                                          navigate(`/reports?${params.toString()}`);
                                        } else {
                                          toast({
                                            title: "Report not available",
                                            description: `Test is ${first.status}. Report will be available after completion.`,
                                            variant: "destructive"
                                          });
                                        }
                                      }}
                                      className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-50 to-indigo-50 text-purple-500 text-xs font-semibold border border-purple-200/60 hover:from-purple-100 hover:to-indigo-100 hover:border-purple-300 hover:shadow-sm transition-all duration-200 shadow-xs"
                                    >
                                      <FileText className="h-3 w-3 mr-1" />
                                      Ref: {first.referenceId}
                                    </Button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>

                      {open &&
                        group.map((t) => {
                          const cfg = STATUS_CONFIG[t.status];
                          return (
                            <TableRow key={t._id} className="bg-white hover:bg-muted/30">
                              <TableCell />
                              <TableCell>
                                <div className="pl-6">
                                  <div className="font-medium">{t.name}</div>
                                  {groupBy === "patient" ? (
                                    // ✅ Show sample chip
                                    <div className="mt-1">
                                      {sampleCollectionEnabled && (
                                        <span className="px-2 py-0.5 text-xs rounded bg-blue-50 text-blue-700 border border-blue-200">
                                          Sample: {t.sampleNumber || "Not Collected"}
                                        </span>
                                      )}
                                      {/* ✅ INDIVIDUAL TEST REFERENCE ID - CLICKABLE */}
                                      {t.referenceId && (
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => {
                                            if (first.status === "completed" || first.status === "approved") {
                                              // ✅ ALL TIME DATE RANGE SET KAREIN
                                              const params = new URLSearchParams({
                                                referenceId: first.referenceId,
                                                patientId: first.patientId,
                                                patientName: first.patientName,
                                                rangeOption: "all", // ✅ ALL TIME
                                                startDate: dayjs().subtract(1, 'year').format("YYYY-MM-DD"), // ✅ 1 YEAR BACK
                                                endDate: dayjs().add(1, 'day').format("YYYY-MM-DD") // ✅ TOMORROW
                                              });

                                              navigate(`/reports?${params.toString()}`);
                                            } else {
                                              toast({
                                                title: "Report not available",
                                                description: `Test is ${first.status}. Report will be available after completion.`,
                                                variant: "destructive"
                                              });
                                            }
                                          }}
                                          className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-50 to-indigo-50 text-purple-500 text-xs font-semibold border border-purple-200/60 hover:from-purple-100 hover:to-indigo-100 hover:border-purple-300 hover:shadow-sm transition-all duration-200 shadow-xs"
                                        >
                                          <FileText className="h-3 w-3 mr-1" />
                                          Ref: {t.referenceId}
                                        </Button>
                                      )}

                                    </div>
                                  ) : (
                                    // ✅ Show patient info
                                    <div className="text-xs text-muted-foreground mt-1">
                                      Patient: {t.patientName}
                                      {/* ✅ ADD REFERENCE ID BUTTON HERE TOO */}
                                      {t.referenceId && (
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => {
                                            if (first.status === "completed" || first.status === "approved") {
                                              // ✅ ALL TIME DATE RANGE SET KAREIN
                                              const params = new URLSearchParams({
                                                referenceId: first.referenceId,
                                                patientId: first.patientId,
                                                patientName: first.patientName,
                                                rangeOption: "all", // ✅ ALL TIME
                                                startDate: dayjs().subtract(1, 'year').format("YYYY-MM-DD"), // ✅ 1 YEAR BACK
                                                endDate: dayjs().add(1, 'day').format("YYYY-MM-DD") // ✅ TOMORROW
                                              });

                                              navigate(`/reports?${params.toString()}`);
                                            } else {
                                              toast({
                                                title: "Report not available",
                                                description: `Test is ${first.status}. Report will be available after completion.`,
                                                variant: "destructive"
                                              });
                                            }
                                          }}
                                          className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-50 to-indigo-50 text-purple-500 text-xs font-semibold border border-purple-200/60 hover:from-purple-100 hover:to-indigo-100 hover:border-purple-300 hover:shadow-sm transition-all duration-200 shadow-xs"
                                        >
                                          <FileText className="h-3 w-3 mr-1" />
                                          Ref: {t.referenceId}
                                        </Button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>{t.collectionSpot || "-"}</TableCell>
                              <TableCell>
                                {getFullCollectionDateTime(t.collectionDate, t.collectionTime)}
                              </TableCell>
                              <TableCell>
                                <Badge className={cfg.color}>
                                  <cfg.icon className="h-3 w-3 mr-1" />
                                  {cfg.label}
                                </Badge>
                              </TableCell>
                              <TableCell>{renderActions(t)}</TableCell>
                            </TableRow>
                          );
                        })}
                    </Fragment>
                  );
                })}
              </TableBody>

            </Table>
          )}
        </Card>

        {/* Dialogs + Pagination */}

        <TestPerformDialog
          open={performDialogOpen}
          onClose={() => setPerformDialogOpen(false)}
          test={performTest}
          onTestStarted={handleTestStarted}
        />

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
          onOpenChange={(o) => {
            setDialogOpen(o);
            if (!o) setSelectedTest(null);
          }}
          onSave={handleSaveResult}
        />
        {mappedTests.length > 0 && (
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        )}
      </div>
    </IfHasPermission>
  );
}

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
  XCircle,
} from "lucide-react";
import dayjs from "dayjs";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import Pagination from "@/components/Pagination";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { useLocation } from "react-router-dom";

// ---- Types ----
type TestStatus = "pending" | "in-progress" | "completed" | "approved" | "cancelled";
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
  sampleCollectionType?: string;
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
  cancelled: {
    icon: XCircle,
    color: "bg-red-100 text-red-700 border border-red-200 px-2 py-0.5 rounded-full",
    label: "Cancelled",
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
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { getFullCollectionDateTime, formatDate, inventoryEnabled,
    sampleCollectionMode, } = useLabFormat();
  const isSampleDisabled = sampleCollectionMode === "disabled";
  const isSampleBasic = sampleCollectionMode === "basic";
  const isSampleAdvanced = sampleCollectionMode === "advanced";

  // --- State ---
  const [isSaving, setIsSaving] = useState(false);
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

  const totalColumns =
    2 + // Patient/Test
    (isSampleBasic ? 1 : 0) +
    (isSampleAdvanced ? 2 : 0) +
    2; // Status + Actions

  // ✅ AUTO-FILTER FROM URL PARAMETERS
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const patientId = urlParams.get('patientId');
    const referenceId = urlParams.get('referenceId');
    const patientName = urlParams.get('patientName');

    // ✅ REFERENCE ID PRIORITY Basis
    if (referenceId) {
      setSampleSearch(referenceId);
    }
    // ✅ AGAR REFERENCE ID NAHI HAI TO PATIENT ID SE FILTER
    else if (patientId) {
      setSampleSearch(patientId);
    }
    // ✅ LAST OPTION PATIENT NAME
    else if (patientName) {
      setSampleSearch(patientName);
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
          patientId: patientId || undefined,
          referenceId: referenceId || undefined,
          patientName: patientName || undefined,
        },
      })
      .then((res) => {
        setTests(res.data.data || []);
        setTotal(res.data.total || 0);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [debouncedSearchTerm, statusFilter, page, pageSize, startDate, endDate, refreshKey, location.search, user?.labId]);

  // Map API → TestRecord
  const mappedTests = useMemo<TestRecord[]>(() => {
    if (!Array.isArray(tests)) return [];

    return tests
      .map((test: any): TestRecord => {
        return {
          _id: test._id,
          testId: test.test?._id,
          testType: test.test?.testType || "pathology",
          name: test.test?.testName || "-",
          patientName: test.patient?.fullName || "-",
          patient: test.patient?._id || "",
          patientId: test.patient?.patientId || "",
          visitDate: test.visitDate,
          status: test.status as TestStatus,
          gender: test.patient?.gender || "male",
          sampleNumber: test.sampleNumber,
          collectionSpot: test.collectionSpot ?? "-",
          collectionDate: test.collectionDate ?? null,
          collectionTime: test.collectionTime ?? "",
          referenceId: test.referenceId || null,
          sampleCollectionType: test.sampleCollectionType || "lab",
        };
      })
      .filter((t) => t._id)
      .sort((a, b) => {
        const ta = new Date(a.visitDate || a._id).getTime();
        const tb = new Date(b.visitDate || b._id).getTime();
        return tb - ta;
      });
  }, [tests]);

  // Grouping
  const groupedTests = useMemo(() => {
    if (groupBy === "patient") {
      const groups: Record<string, TestRecord[]> = {};
      mappedTests.forEach((test) => {
        const key = test.patientId || test.patient;
        if (!groups[key]) groups[key] = [];
        groups[key].push(test);
      });
      return groups;
    }
    return mappedTests.reduce((acc, test) => {
      acc[test._id] = [test];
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
    if (isSampleAdvanced && t.testType?.toLowerCase() === "pathology" && !t.sampleNumber) {
      toast({
        title: "Sample must be collected first",
        variant: "destructive",
      });
      return;
    }
    setPerformTest(t);
    if (inventoryEnabled) {
      setPerformDialogOpen(true);
    } else {
      handleTestStarted(t._id);
      setTimeout(() => {
        setSelectedTest(t);
        setDialogOpen(true);
      }, 100);
    }
  };

  const renderActions = (t: TestRecord) => {
    switch (t.status) {
      case "pending":
        const isPathology = t.testType?.toLowerCase() === "pathology";
        const isDisabled = isSampleAdvanced && isPathology && !t.sampleNumber;
        return (
          <IfHasPermission permission="process_test">
            <div className="flex flex-col items-start">
              <Button
                size="sm"
                disabled={isDisabled}
                onClick={() => !isDisabled && handleStartProcessing(t)}
                className={`transition ${isDisabled
                  ? "bg-blue-200 text-white cursor-not-allowed"
                  : "bg-blue-600 text-white hover:bg-blue-700"
                  }`}
              >
                <Play className="h-4 w-4 mr-1" />
                Start
              </Button>
              {isDisabled && (
                <span className="text-xs text-gray-500 mt-1">
                  Please enter sample number first
                </span>
              )}
            </div>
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
                onClick={() => navigate(`/lab/test-results/report/${t._id}`)}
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
    if (isSaving) return;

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
    setIsSaving(true);
    try {
      updateTestStatus(selectedTest!._id, "completed");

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

      await apiClient.post("/test-results", payload);
      await apiClient.patch(
        `/patient-test/${selectedTest!._id}/status`,
        { status: "completed" },
      );

      toast({ title: "Result saved successfully" });
      setDialogOpen(false);
      setSelectedTest(null);
    } catch (error: any) {
      updateTestStatus(selectedTest!._id, "in-progress");
      toast({
        title: "Failed to save result",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
      setRefreshKey((p) => p + 1);
    }
  };

  // Reference ID Badge Component
  const RefBadge = ({
    t,
    navigate,
    toast,
  }: {
    t: TestRecord;
    navigate: any;
    toast: any;
  }) =>
    t.referenceId ? (
      <button
        onClick={() => {
          if (t.status === "completed" || t.status === "approved") {
            const params = new URLSearchParams({
              referenceId: t.referenceId!,
              patientId: t.patientId,
              patientName: t.patientName,
              rangeOption: "all",
              startDate: dayjs().subtract(1, "year").format("YYYY-MM-DD"),
              endDate: dayjs().add(1, "day").format("YYYY-MM-DD"),
            });
            navigate(`/lab/reports?${params.toString()}`);
          } else {
            toast({
              title: "Report not available",
              description: `Test is ${t.status}. Available after completion.`,
              variant: "destructive",
            });
          }
        }}
        className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium
                 bg-violet-50 text-violet-700 border border-violet-200 rounded-md
                 hover:bg-violet-100 transition-colors"
      >
        <FileText className="h-3 w-3" />
        {t.referenceId}
      </button>
    ) : null;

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
            <div className="flex bg-muted rounded-lg p-1">
              <Button
                size="sm"
                variant={groupBy === "sample" ? "default" : "ghost"}
                onClick={() => setGroupBy("sample")}
                className="flex items-center"
              >
                <TestTube2 className="h-4 w-4 mr-1" />
                Sample
              </Button>
              <Button
                size="sm"
                variant={groupBy === "patient" ? "default" : "ghost"}
                onClick={() => setGroupBy("patient")}
                className="flex items-center"
              >
                <Users className="h-4 w-4 mr-1" />
                Patient
              </Button>
            </div>
          </div>
        </Card>

        {/* SAMPLE MODE — Flat Table */}
        {groupBy === "sample" && (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50 border-b border-slate-200">
                <TableHead className="font-semibold text-slate-700 w-[220px]">
                  Sample / Patient
                </TableHead>
                <TableHead className="font-semibold text-slate-700">Test</TableHead>
                {(isSampleBasic || isSampleAdvanced) && (
                  <TableHead className="font-semibold text-slate-700 w-[140px]">
                    Collection Spot
                  </TableHead>
                )}
                {isSampleAdvanced && (
                  <TableHead className="font-semibold text-slate-700 w-[130px]">
                    Date / Time
                  </TableHead>
                )}
                <TableHead className="font-semibold text-slate-700 w-[130px]">
                  Status
                </TableHead>
                <TableHead className="font-semibold text-slate-700 w-[220px]">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {mappedTests.map((t) => {
                const cfg = STATUS_CONFIG[t.status];
                const isPathology = t.testType?.toLowerCase() === "pathology";

                return (
                  <TableRow
                    key={t._id}
                    className="hover:bg-slate-50 border-b border-slate-100 transition-colors"
                  >
                    {/* Col 1 — Sample + Patient */}
                    <TableCell className="py-3">
                      <div className="flex flex-col gap-1">
                        {isSampleAdvanced && isPathology ? (
                          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                            <TestTube2 className="h-3.5 w-3.5 text-blue-500" />
                            {t.sampleNumber || (
                              <span className="text-amber-600 font-medium">
                                Not Collected
                              </span>
                            )}
                          </span>
                        ) : null}
                        <span className="text-xs text-slate-500">{t.patientName}</span>
                        <span className="text-xs text-slate-400">{t.patientId}</span>
                        <RefBadge t={t} navigate={navigate} toast={toast} />
                      </div>
                    </TableCell>

                    {/* Col 2 — Test Name */}
                    <TableCell className="py-3">
                      <span className="text-sm font-medium text-slate-800">
                        {t.name}
                      </span>
                    </TableCell>

                    {/* Col 3 — Collection Spot */}
                    {(isSampleBasic || isSampleAdvanced) && (
                      <TableCell className="py-3">
                        <div className="flex items-center gap-1.5 text-sm text-slate-600">
                          <MapPin className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />

                          {/* Basic Mode - sampleCollectionType dikhao */}
                          {isSampleBasic && (t.sampleCollectionType || "-")}

                          {/* Advanced Mode - collectionSpot dikhao */}
                          {isSampleAdvanced && (t.collectionSpot || "-")}

                          {/* Agar dono empty hain to "-" dikhao */}
                          {!t.sampleCollectionType && !t.collectionSpot && "-"}
                        </div>
                      </TableCell>
                    )}

                    {/* Col 4 — Date/Time (advanced only) */}
                    {isSampleAdvanced && (
                      <TableCell className="py-3">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-slate-700">
                            {t.collectionDate ? formatDate(t.collectionDate) : "-"}
                          </span>
                          <span className="text-xs text-slate-400">
                            {t.collectionTime || "-"}
                          </span>
                        </div>
                      </TableCell>
                    )}

                    {/* Col 5 — Status */}
                    <TableCell className="py-3">
                      <Badge className={cfg.color}>
                        <cfg.icon className="h-3 w-3 mr-1" />
                        {cfg.label}
                      </Badge>
                    </TableCell>

                    {/* Col 6 — Actions */}
                    <TableCell className="py-3">{renderActions(t)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        {/* PATIENT MODE — Card Grid */}
        {/* PATIENT MODE — Responsive Card Grid */}
        {groupBy === "patient" && (
          <div className="divide-y divide-slate-100">
            {Object.entries(groupedTests).map(([key, group]) => {
              const first = group[0];
              const open = expandedGroups.includes(key);

              const statusCounts = group.reduce((acc, t) => {
                acc[t.status] = (acc[t.status] || 0) + 1;
                return acc;
              }, {} as Record<string, number>);

              const hasPending = statusCounts["pending"] > 0;
              const hasInProgress = statusCounts["in-progress"] > 0;
              const allCompleted = group.every(
                (t) => t.status === "completed" || t.status === "approved"
              );

              return (
                <div key={key} className="group">
                  {/* ✅ FIX 5: flex-wrap added, px reduced on mobile */}
                  <div
                    className={`flex items-center gap-3 px-3 sm:px-5 py-3.5 cursor-pointer
                        transition-colors duration-150 flex-wrap
                        ${open
                        ? "bg-blue-50 border-l-[3px] border-l-blue-500"
                        : "hover:bg-slate-50 border-l-[3px] border-l-transparent"
                      }`}
                    onClick={() => toggleExpand(key)}
                  >
                    <div className="flex-shrink-0 text-slate-400">
                      {open ? (
                        <ChevronDown className="h-4 w-4 text-blue-500" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </div>

                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center
                          text-sm font-bold flex-shrink-0
                          ${allCompleted
                          ? "bg-emerald-100 text-emerald-700"
                          : hasPending
                            ? "bg-amber-100 text-amber-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                    >
                      {first.patientName?.charAt(0)?.toUpperCase() || "?"}
                    </div>

                    {/* ✅ Patient info — flex-1 with min-w-0 for truncation */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-slate-800 truncate">
                          {first.patientName}
                        </span>
                        <span className="text-xs text-slate-400">{first.patientId}</span>
                        {Array.from(
                          new Set(group.map((t) => t.referenceId).filter(Boolean))
                        ).map((refId) => {
                          const refTest = group.find((t) => t.referenceId === refId)!;
                          return (
                            <RefBadge key={refId} t={refTest} navigate={navigate} toast={toast} />
                          );
                        })}
                      </div>
                    </div>

                    {/* ✅ FIX 5: flex-wrap allowed on right badges */}
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-medium">
                        {group.length} test{group.length > 1 ? "s" : ""}
                      </span>
                      {hasPending && (
                        <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                          {statusCounts["pending"]} pending
                        </span>
                      )}
                      {hasInProgress && (
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                          {statusCounts["in-progress"]} in progress
                        </span>
                      )}
                      {allCompleted && (
                        <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle className="h-3 w-3" /> All done
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Expanded Section */}
                  {open && (
                    // ✅ FIX 4: overflow-x-auto wrapper
                    <div className="bg-white border-l-[3px] border-l-blue-200 overflow-x-auto">

                      {/* ✅ FIX 1+2: min-w for scroll, responsive padding */}
                      <div className="min-w-[500px]">

                        {/* Sub-header */}
                        <div
                          className={`
                    grid border-b border-slate-100 bg-slate-50/80
                    px-4 sm:px-8 py-2
                    text-[11px] font-semibold text-slate-500 uppercase tracking-wide
                    ${isSampleAdvanced
                              ? "grid-cols-[1fr_100px_120px_100px_auto]"
                              : isSampleBasic
                                ? "grid-cols-[1fr_120px_100px_auto]"
                                : "grid-cols-[1fr_100px_auto]"
                            }
                  `}
                        >
                          <span>Test Name</span>
                          {(isSampleBasic || isSampleAdvanced) && <span>Spot</span>}
                          {isSampleAdvanced && <span>Date / Time</span>}
                          <span>Status</span>
                          <span>Actions</span>
                        </div>

                        {/* Test Rows */}
                        {group.map((t, idx) => {
                          const cfg = STATUS_CONFIG[t.status];
                          const isPathology = t.testType?.toLowerCase() === "pathology";
                          const isLast = idx === group.length - 1;

                          return (
                            <div
                              key={t._id}
                              className={`
                        grid items-center
                        px-4 sm:px-8 py-3
                        hover:bg-blue-50/40 transition-colors
                        ${!isLast ? "border-b border-slate-100" : ""}
                        ${isSampleAdvanced
                                  ? "grid-cols-[1fr_100px_120px_100px_auto]"
                                  : isSampleBasic
                                    ? "grid-cols-[1fr_120px_100px_auto]"
                                    : "grid-cols-[1fr_100px_auto]"
                                }
                      `}
                            >
                              {/* Test Name */}
                              <div className="flex flex-col gap-1 min-w-0 pr-3">
                                <span className="text-sm font-medium text-slate-800 truncate">
                                  {t.name}
                                </span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {isSampleAdvanced && isPathology && (
                                    <span className="inline-flex items-center gap-1 text-[11px]
                                             bg-blue-50 text-blue-700 border border-blue-200
                                             px-1.5 py-0.5 rounded">
                                      <TestTube2 className="h-3 w-3" />
                                      {t.sampleNumber || (
                                        <span className="text-amber-600">No Sample</span>
                                      )}
                                    </span>
                                  )}
                                  <RefBadge t={t} navigate={navigate} toast={toast} />
                                </div>
                              </div>

                              {/* ✅ FIX 3: TableCell → plain div */}
                              {(isSampleBasic || isSampleAdvanced) && (
                                <div className="flex items-center gap-1.5 text-sm text-slate-600">
                                  <MapPin className="h-3.5 w-3.5 text-slate-400 flex-shrink-0" />
                                  <span className="truncate">
                                    {isSampleBasic
                                      ? (t.sampleCollectionType || "-")
                                      : (t.collectionSpot || "-")
                                    }
                                  </span>
                                </div>
                              )}

                              {/* Date/Time */}
                              {isSampleAdvanced && (
                                <div className="flex flex-col">
                                  <span className="text-sm font-medium text-slate-700">
                                    {t.collectionDate ? formatDate(t.collectionDate) : "-"}
                                  </span>
                                  <span className="text-xs text-slate-400">
                                    {t.collectionTime || "-"}
                                  </span>
                                </div>
                              )}

                              {/* Status */}
                              <div>
                                <Badge className={cfg.color}>
                                  <cfg.icon className="h-3 w-3 mr-1" />
                                  {cfg.label}
                                </Badge>
                              </div>

                              {/* Actions */}
                              <div>{renderActions(t)}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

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
                patientNo: selectedTest.patientId,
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
          updateStatus={updateTestStatus}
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
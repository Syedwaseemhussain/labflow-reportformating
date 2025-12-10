import { useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ArrowDownToLine, FileText, Printer, Search, Eye, ChevronDown, ChevronRight, Users, Share, List, Grid2x2 as Grid, Filter, Calendar, Clock, CircleCheck as CheckCircle, CircleAlert as AlertCircle } from "lucide-react";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { ReportItem } from "@labs/components/reports/ReportItem";
import { useReportActions } from "@labs/hooks/useReportActions";
import { PrintModeDialog } from "@labs/components/PrintModeDialog";
import Pagination from "@/components/Pagination";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import dayjs from "dayjs";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { useLocation } from "react-router-dom";
import { BulkActionsBar } from "../components/reports/BulkActionsBar";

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
  referenceId?: string;
  paymentStatus?: "paid" | "unpaid" | "partial";
  paidAmount?: number;
  totalAmount?: number;
}

interface GroupedReports {
  patientId: string;
  patientName: string;
  date: string;
  reports: Report[];
  isExpanded: boolean;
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

// Get status icon
const getStatusIcon = (status?: string) => {
  switch (status?.toLowerCase()) {
    case "pending": return <Clock className="h-4 w-4" />;
    case "in-progress": return <AlertCircle className="h-4 w-4" />;
    case "completed": return <CheckCircle className="h-4 w-4" />;
    case "approved": return <CheckCircle className="h-4 w-4" />;
    default: return <FileText className="h-4 w-4" />;
  }
};

// Group reports by patient and date
const groupReportsByPatientAndDate = (reports: Report[]): GroupedReports[] => {
  const groups: Record<string, GroupedReports> = {};

  reports.forEach(report => {
    const patientId = report.patientTest?.patient?.patientId || 'unknown';
    const patientName = report.patientTest?.patient?.fullName || 'Unknown Patient';
    const reportDate = dayjs(report.createdAt).format('YYYY-MM-DD');

    const groupKey = `${patientId}-${reportDate}`;

    if (!groups[groupKey]) {
      groups[groupKey] = {
        patientId,
        patientName,
        date: reportDate,
        reports: [],
        isExpanded: false
      };
    }

    groups[groupKey].reports.push(report);
  });

  return Object.values(groups).sort((a, b) =>
    dayjs(b.date).valueOf() - dayjs(a.date).valueOf()
  );
};

// View Types
type ViewMode = "flat" | "grouped";

export default function Reports() {
  const { token, user } = useAuth();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [currentTab, setCurrentTab] = useState<Report["status"] | "all">("all");
  const [selectedReports, setSelectedReports] = useState<string[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [printDialogOpen, setPrintDialogOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [selectedGroupForAction, setSelectedGroupForAction] = useState<GroupedReports | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [rangeOption, setRangeOption] = useState("today");
  const [startDate, setStartDate] = useState(dayjs().startOf("day").format("YYYY-MM-DD"));
  const [endDate, setEndDate] = useState(dayjs().endOf("day").format("YYYY-MM-DD"));
  const [totalCount, setTotalCount] = useState(0);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [processingActions, setProcessingActions] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem("reports-view-mode");
    return (saved as ViewMode) || "flat";
  });
  const { toast } = useToast();
  const {
    handleReportAction,
    handleBulkPrint,
    handleBulkDownload,
    handleBulkShare,
    isLoading: isActionLoading,
    progress: actionProgress,
    currentStage: actionStage
  } = useReportActions();

  //for view 
  useEffect(() => {
    localStorage.setItem("reports-view-mode", viewMode);
  }, [viewMode]);


  // ✅ URL se referenceId auto-filter
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const referenceId = urlParams.get('referenceId');
    const patientName = urlParams.get('patientName');
    const patientId = urlParams.get('patientId');
    const rangeOption = urlParams.get('rangeOption');
    const startDateParam = urlParams.get('startDate');
    const endDateParam = urlParams.get('endDate');

    // ✅ DATE RANGE SET KAREIN AGAR URL SE AAYA HAI
    if (rangeOption) {
      setRangeOption(rangeOption);
    }
    if (startDateParam) {
      setStartDate(startDateParam);
    }
    if (endDateParam) {
      setEndDate(endDateParam);
    }

    // ✅ SEARCH FILTER SET KAREIN
    if (referenceId) {
      setSearchQuery(referenceId);
    } else if (patientId) {
      setSearchQuery(patientId);
    } else if (patientName) {
      setSearchQuery(patientName);
    }

    // ✅ Reset to first page when URL filters come
    if (referenceId || patientId || patientName) {
      setPage(1);
    }
  }, [location.search]);


  // Group reports by patient and date
  const groupedReports = useMemo(() => {
    return groupReportsByPatientAndDate(reports);
  }, [reports]);

  useEffect(() => {
    setPage(1); // Reset page when date range changes
  }, [startDate, endDate, rangeOption]);

  // Fetch reports from server with all filters
  useEffect(() => {
    const fetchReports = async () => {
      if (!token) return;

      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: pageSize.toString(),
          ...(currentTab !== "all" && { status: currentTab }),
          ...(searchQuery && { search: searchQuery }),
          ...(startDate && { startDate: dayjs(startDate).startOf("day").toISOString() }), // ✅ full ISO
          ...(endDate && { endDate: dayjs(endDate).endOf("day").toISOString() }),         // ✅ full ISO
          includePaymentStatus: "true",
        });

        //  console.log("🔍 API URL:", `/test-results/reports?${params.toString()}`);

        const res = await apiClient.get(`/test-results/reports?${params.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        setReports(res.data.data || []);
        setTotalCount(res.data.totalCount || 0);
        setStatusCounts(res.data.statusCounts || {});
      } catch (err) {
        console.error("❌ API Error:", err);
        toast({
          title: "Failed to load reports",
          description: "Please try again later",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchReports();
  }, [token, page, pageSize, currentTab, searchQuery, startDate, endDate, toast]);

  // Reset to first page when filters change
  useEffect(() => {
    setPage(1);
  }, [currentTab, searchQuery, startDate, endDate]);

  // Direct print without blob opening
  // const handlePrintClick = async (report: Report) => {
  //   const actionId = `print-${report._id}`;
  //   setProcessingActions(prev => new Set(prev).add(actionId));

  //   try {
  //     await handleReportAction("print", report, "single");
  //     toast({
  //       title: "Print initiated",
  //       description: "Report sent to printer successfully"
  //     });
  //   } catch (error) {
  //     toast({
  //       title: "Print failed",
  //       description: "Could not print the report",
  //       variant: "destructive"
  //     });
  //   } finally {
  //     setProcessingActions(prev => {
  //       const newSet = new Set(prev);
  //       newSet.delete(actionId);
  //       return newSet;
  //     });
  //   }
  // };

  // For bulk/group prints, show dialog
  const handleBulkPrintClick = (reports: Report[]) => {
    setSelectedGroupForAction({
      patientId: "bulk",
      patientName: "Multiple Reports",
      date: dayjs().format('YYYY-MM-DD'),
      reports: reports,
      isExpanded: false
    });
    setPrintDialogOpen(true);
  };

  const handlePrintModeSelect = async (mode: string) => {
    if (selectedReport) {
      await handleReportAction("print", selectedReport, mode);
    } else if (selectedGroupForAction) {
      const processingToast = toast({
        title: `Printing ${selectedGroupForAction.reports.length} reports`,
        description: "Please wait while we prepare your documents."
      });

      try {
        await Promise.all(
          selectedGroupForAction.reports.map(async (report, index) => {
            if (index > 0) {
              await new Promise(resolve => setTimeout(resolve, 300));
            }
            await handleReportAction("print", report, mode);
          })
        );

        processingToast.dismiss();
        toast({
          title: "Print Complete",
          description: `Successfully printed ${selectedGroupForAction.reports.length} reports.`
        });
      } catch (error) {
        processingToast.dismiss();
        toast({
          title: "Print Failed",
          description: "Some reports could not be printed.",
          variant: "destructive"
        });
      }
    }

    setPrintDialogOpen(false);
    setSelectedReport(null);
    setSelectedGroupForAction(null);
  };

  const handleActionWithPrintDialog = (action: string, report: Report) => {
    if (action === "print") {
      setSelectedReport(report);
      setPrintDialogOpen(true);
    } else {
      handleReportAction(action, report);
    }

  };

  const toggleReportSelection = (id: string) => {
    setSelectedReports(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleGroupSelection = (group: GroupedReports) => {
    const groupReportIds = group.reports.map(r => r._id);
    const allSelected = groupReportIds.every(id => selectedReports.includes(id));

    if (allSelected) {
      setSelectedReports(prev => prev.filter(id => !groupReportIds.includes(id)));
    } else {
      setSelectedReports(prev => [...new Set([...prev, ...groupReportIds])]);
    }
  };

  const toggleGroupExpansion = (groupKey: string) => {
    setExpandedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(groupKey)) {
        newSet.delete(groupKey);
      } else {
        newSet.add(groupKey);
      }
      return newSet;
    });
  };

  const handleTogglePage = () => {
    if (reports.length === 0) return;

    const allReportIds = viewMode === "grouped"
      ? groupedReports.flatMap(group => group.reports.map(r => r._id))
      : reports.map(report => report._id);

    const allSelected = allReportIds.every(id => selectedReports.includes(id));

    if (allSelected) {
      setSelectedReports([]);
    } else {
      setSelectedReports(allReportIds);
    }
  };

  // Payment Status Badge Component
  const PaymentStatusBadge = ({ paymentStatus, paidAmount, totalAmount }: {
    paymentStatus?: string;
    paidAmount?: number;
    totalAmount?: number;
  }) => {
    if (!paymentStatus || paymentStatus === 'paid') {
      return null; // Paid hai to kuch nahi show karenge
    }

    const getPaymentConfig = (status: string) => {
      switch (status?.toLowerCase()) {
        case 'unpaid':
          return {
            color: 'bg-red-100 text-red-800 border-red-200',
            icon: AlertCircle,
            label: 'Unpaid'
          };
        case 'partial':
          return {
            color: 'bg-amber-100 text-amber-800 border-amber-200',
            icon: AlertCircle,
            label: `Partial (${paidAmount || 0}/${totalAmount || 0})`
          };
        default:
          return {
            color: 'bg-gray-100 text-gray-800 border-gray-200',
            icon: AlertCircle,
            label: status || 'Unknown'
          };
      }
    };

    const config = getPaymentConfig(paymentStatus);

    return (
      <Badge className={`text-xs ${config.color} font-medium`}>
        <div className="flex items-center gap-1">
          <config.icon className="h-3 w-3" />
          <span className="capitalize">{config.label}</span>
        </div>
      </Badge>
    );
  };

  const getTabTitle = (tab: string) => {
    switch (tab.toLowerCase()) {
      case "all": return "All Reports";
      case "pending": return "Pending";
      case "in-progress": return "In Progress";
      case "completed": return "Completed";
      case "approved": return "Approved";
      default: return "Reports";
    }
  };

  // Group-wise actions - one click for all reports in group
  const handleGroupAction = async (action: "print" | "download" | "share", group: GroupedReports) => {
    if (group.reports.length === 0) return;

    const actionId = `group-${action}-${group.patientId}`;
    setProcessingActions(prev => new Set(prev).add(actionId));

    // ✅ PRINT: Use new handleBulkPrint
    if (action === "print") {
      const reportIds = group.reports.map(r => r._id);
      await handleBulkPrint(reportIds);
      setProcessingActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(actionId);
        return newSet;
      });
      return;
    }

    // ✅ SHARE: Use handleBulkShare
    if (action === "share") {
      const reportIds = group.reports.map(r => r._id);
      await handleBulkShare(reportIds); // ✅ Single PDF for all reports
      setProcessingActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(actionId);
        return newSet;
      });
      return;
    }

    // ✅ DOWNLOAD: Use handleBulkDownload
    if (action === "download") {
      const reportIds = group.reports.map(r => r._id);
      await handleBulkDownload(reportIds);
      setProcessingActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(actionId);
        return newSet;
      });
      return;
    }

    // ✅ DOWNLOAD/SHARE: Keep existing logic
    const processingToast = toast({
      title: `Processing ${group.reports.length} reports for ${group.patientName}`,
      description: "Please wait while we prepare your documents."
    });

    try {
      await Promise.all(
        group.reports.map(async (report, index) => {
          if (index > 0) {
            await new Promise(resolve => setTimeout(resolve, 200));
          }
          await handleReportAction(action, report);
        })
      );

      processingToast.dismiss();
      toast({
        title: `${action.charAt(0).toUpperCase() + action.slice(1)} Complete`,
        description: `Successfully processed ${group.reports.length} reports for ${group.patientName}.`
      });
    } catch (error) {
      processingToast.dismiss();
      toast({
        title: "Action Failed",
        description: "Some reports could not be processed.",
        variant: "destructive"
      });
    } finally {
      setProcessingActions(prev => {
        const newSet = new Set(prev);
        newSet.delete(actionId);
        return newSet;
      });
    }
  };

  const getBulkActionHandler = (action: "print" | "download" | "share") => {
    return async () => {
      if (selectedReports.length === 0) {
        toast({
          title: "No reports selected",
          description: `Please select reports to ${action}.`,
          variant: "default"
        });
        return;
      }

      const selectedReportsData = reports.filter(r => selectedReports.includes(r._id));
      const reportIds = selectedReportsData.map(r => r._id);

      // ✅ Share ke liye handleBulkAction use karo
      if (action === "share") {
        await handleBulkShare(reportIds); // ✅ Share option pass karo
        return;
      }

      // ✅ PRINT: Use new handleBulkPrint
      if (action === "print") {
        await handleBulkPrint(reportIds);
        return;
      }

      // ✅ DOWNLOAD: Use handleBulkDownload (NEW)
      if (action === "download") {
        await handleBulkDownload(reportIds);
        return;
      }

      // ✅ DOWNLOAD/SHARE: Keep existing logic
      const processingToast = toast({
        title: `Processing ${selectedReports.length} report(s)`,
        description: "Please wait while we prepare your documents."
      });

      try {
        await Promise.all(
          selectedReportsData.map(async (report, index) => {
            if (index > 0) {
              await new Promise(resolve => setTimeout(resolve, 200));
            }
            await handleReportAction(action, report);
          })
        );

        processingToast.dismiss();
        toast({
          title: `Bulk ${action.charAt(0).toUpperCase() + action.slice(1)} Complete`,
          description: `Successfully processed ${selectedReports.length} report(s).`
        });
      } catch (error) {
        processingToast.dismiss();
        toast({
          title: "Action Failed",
          description: "Some reports could not be processed.",
          variant: "destructive"
        });
      }
    };
  };

  const TABS: Report["status"][] = ["in-progress", "completed", "approved"];

  // Enhanced stats data with proper styling
  const statsData = [
    {
      label: "Total",
      value: totalCount,
      bgColor: "bg-blue-50",
      textColor: "text-blue-800",
      labelColor: "text-blue-600",
      iconBg: "bg-blue-100",
      icon: FileText
    },
    {
      label: "In-Progress",
      value: statusCounts["in-progress"] || 0,
      bgColor: "bg-yellow-50",
      textColor: "text-yellow-800",
      labelColor: "text-yellow-600",
      iconBg: "bg-yellow-100",
      icon: Clock
    },
    {
      label: "Completed",
      value: statusCounts.completed || 0,
      bgColor: "bg-green-50",
      textColor: "text-green-800",
      labelColor: "text-green-600",
      iconBg: "bg-green-100",
      icon: CheckCircle
    },
    {
      label: "Approved",
      value: statusCounts.approved || 0,
      bgColor: "bg-purple-50",
      textColor: "text-purple-800",
      labelColor: "text-purple-600",
      iconBg: "bg-purple-100",
      icon: CheckCircle
    }
  ];

  // Group Item Component
  const GroupItem = ({ group }: { group: GroupedReports }) => {
    const groupKey = `${group.patientId}-${group.date}`;
    const isExpanded = expandedGroups.has(groupKey);
    const referenceId = group.reports[0]?.referenceId;
    const groupReportIds = group.reports.map(r => r._id);
    const allSelected = groupReportIds.every(id => selectedReports.includes(id));
    const someSelected = groupReportIds.some(id => selectedReports.includes(id));
    const isProcessing = processingActions.has(`group-print-${group.patientId}`) ||
      processingActions.has(`group-download-${group.patientId}`) ||
      processingActions.has(`group-share-${group.patientId}`);

    // ✅ FIXED: Group level payment status check
    const allUnpaidInGroup = group.reports.every(report =>
      report.paymentStatus && (report.paymentStatus === 'unpaid' || report.paymentStatus === 'Unpaid in Group')
    );

    const hasPartialPayments = group.reports.some(report =>
      report.paymentStatus && (report.paymentStatus === 'partial' || report.paymentStatus === 'Partially Paid')
    );

    const hasUnpaidReports = group.reports.some(report =>
      report.paymentStatus && (report.paymentStatus === 'unpaid' || report.paymentStatus === 'Unpaid in Group')
    );

    // ✅ FIXED: Correct variable name
    const partialPaymentsInGroup = group.reports.filter(report =>
      report.paymentStatus && (report.paymentStatus === 'partial' || report.paymentStatus === 'Partially Paid')
    );

    return (
      <div className="border-b border-gray-200 dark:border-gray-700 transition-all duration-200 hover:bg-gray-50/50 dark:hover:bg-gray-800/50">
        {/* Enhanced Group Header */}
        <div className="flex items-center gap-4 p-4 bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-800/50 dark:to-gray-800/30">
          <Checkbox
            checked={allSelected}
            ref={(el) => {
              if (el) {
                el.indeterminate = someSelected && !allSelected;
              }
            }}
            onCheckedChange={() => toggleGroupSelection(group)}
            className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600 transition-colors"
          />

          <Button
            variant="ghost"
            size="sm"
            onClick={() => toggleGroupExpansion(groupKey)}
            className="h-8 w-8 p-0 hover:bg-white dark:hover:bg-gray-700 transition-all duration-200 hover:scale-105"
          >
            <div className={`transition-transform duration-200 ${isExpanded ? 'rotate-0' : '-rotate-90'}`}>
              <ChevronDown className="h-4 w-4" />
            </div>
          </Button>

          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="flex items-center justify-center w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full">
              <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 mb-2">
                <span className="font-semibold text-gray-900 dark:text-gray-100 truncate text-base">
                  {group.patientName}
                </span>

                {/* ✅ FIXED: GROUP LEVEL PAYMENT STATUS */}
                <div className="flex items-center gap-2">
                  {/* Sirf tabhi show karein jab sare reports unpaid hon */}
                  {allUnpaidInGroup && (
                    <Badge className="bg-red-100 text-red-800 border-red-200 text-xs">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      Unpaid in Group
                    </Badge>
                  )}

                  {/* Partial payments ke liye alag badge */}
                  {hasPartialPayments && !allUnpaidInGroup && (
                    <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-xs">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      Partial Payments
                    </Badge>
                  )}
                </div>

                {/* ✅ REFERENCE ID ADD KAREIN */}
                {referenceId && (
                  <span className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-2 py-1 rounded-md font-mono text-xs border border-purple-200 dark:border-purple-700">
                    Ref: {referenceId}
                  </span>
                )}

                <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                  <span className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-md font-mono text-xs">
                    ID: {group.patientId}
                  </span>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span>{dayjs(group.date).format('DD MMM YYYY')}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                  {group.reports.length} {group.reports.length === 1 ? 'Report' : 'Reports'}
                </Badge>

                <div className="flex gap-2">
                  {Array.from(new Set(group.reports.map(r => r.status))).map(status => (
                    <Badge key={status} className={`text-xs ${getStatusColor(status)} font-medium`}>
                      <div className="flex items-center gap-1">
                        {getStatusIcon(status)}
                        <span className="capitalize">{status.replace('-', ' ')}</span>
                      </div>
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            {/* Group action buttons */}
            <div className="flex gap-1">
              <IfHasPermission permission="print_report">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleGroupAction("print", group);
                  }}
                  disabled={isProcessing}
                  className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50"
                  title={`Print all ${group.reports.length} reports for ${group.patientName}`}
                >
                  <Printer className="h-4 w-4" />
                </Button>
              </IfHasPermission>

              <IfHasPermission permission="download_report">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleGroupAction("download", group);
                  }}
                  disabled={isProcessing}
                  className="h-8 w-8 p-0 text-green-600 hover:bg-green-50"
                  title={`Download all ${group.reports.length} reports for ${group.patientName}`}
                >
                  <ArrowDownToLine className="h-4 w-4" />
                </Button>
              </IfHasPermission>

              <IfHasPermission permission="share_report">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    const reportIds = group.reports.map(r => r._id);
                    handleBulkShare(reportIds, "share");
                  }}
                  disabled={isProcessing}
                  className="h-8 w-8 p-0 text-purple-600 hover:bg-purple-50"
                  title={`Share all ${group.reports.length} reports for ${group.patientName}`}
                >
                  <Share className="h-4 w-4" />
                </Button>
              </IfHasPermission>
            </div>
          </div>
        </div>

        {/* Enhanced Group Content */}
        {isExpanded && (
          <div className="bg-white dark:bg-gray-900 animate-in slide-in-from-top-2 duration-200">
            {group.reports.map((report, index) => (
              <div key={report._id} className="border-t border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-4 p-3 pl-16 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-150">
                  <Checkbox
                    checked={selectedReports.includes(report._id)}
                    onCheckedChange={() => toggleReportSelection(report._id)}
                    className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {report.patientTest?.test?.testName || 'Unknown Test'}
                      </span>

                      {/* ✅ INDIVIDUAL REPORT PAYMENT STATUS */}
                      <PaymentStatusBadge
                        paymentStatus={report.paymentStatus}
                        paidAmount={report.paidAmount}
                        totalAmount={report.totalAmount}
                      />

                      <Badge variant="outline" className="text-xs w-fit">
                        {report.patientTest?.test?.testType || 'Unknown Type'}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <Badge className={`text-xs ${getStatusColor(report.status)} font-medium`}>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(report.status)}
                          <span className="capitalize">{report.status.replace('-', ' ')}</span>
                        </div>
                      </Badge>

                      <span className="text-xs text-gray-600 dark:text-gray-400">
                        Reported by: {report.reportedBy?.name || 'Lab Tech'}
                      </span>
                    </div>
                  </div>

                  {/* Individual Report Actions */}
                  <div className="flex gap-1">
                    <IfHasPermission permission="print_report">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedReport(report);
                          setPrintDialogOpen(true);
                        }}

                        disabled={processingActions.has(`print-${report._id}`)}
                        className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50 transition-all hover:scale-105"
                        title="Print this report"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </Button>
                    </IfHasPermission>

                    <IfHasPermission permission="download_report">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleReportAction("download", report)}
                        className="h-8 w-8 p-0 text-green-600 hover:bg-green-50 transition-all hover:scale-105"
                        title="Download this report"
                      >
                        <ArrowDownToLine className="h-3.5 w-3.5" />
                      </Button>
                    </IfHasPermission>

                    <IfHasPermission permission="view_reports">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleReportAction("view", report)}
                        className="h-8 w-8 p-0 text-gray-600 hover:bg-gray-50 transition-all hover:scale-105"
                        title="View this report"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </IfHasPermission>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Enhanced Flat List View
  const FlatListView = () => (
    <div className="divide-y divide-gray-200 dark:divide-gray-700">
      {reports.map((report, index) => (


        <ReportItem
          key={report._id}
          report={report}
          isSelected={selectedReports.includes(report._id)}
          onToggleSelection={toggleReportSelection}
          onAction={handleActionWithPrintDialog}
          index={index}
          getStatusColor={getStatusColor}
        />
      ))}
    </div>
  );

  // Enhanced Grouped View
  const GroupedListView = () => (
    <div className="space-y-4">
      {groupedReports.map((group) => (
        <div key={`${group.patientId}-${group.date}`} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-shadow">
          <GroupItem group={group} />
        </div>
      ))}
    </div>
  );
  return (
    <IfHasPermission permission="view_reports">
      <div className="min-h-screen">
        {/* ✅ YEH 3 LINES ADD KAREIN: */}
        {selectedReports.length > 0 && (
          <BulkActionsBar
            selectedCount={selectedReports.length}
            totalCount={totalCount}
            onDownload={() => handleBulkDownload(selectedReports)}
            onPrint={() => handleBulkPrint(selectedReports)}
            isLoading={isActionLoading}
            progress={actionProgress}
            currentStage={actionStage}
          />
        )}
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50/30 dark:from-gray-900 dark:via-gray-900 dark:to-blue-950/30">
          <div className="container mx-auto p-4 sm:p-6 lg:p-8 max-w-7xl">
            {/* Enhanced Header */}
            <div className="mb-8 pb-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg">
                      <FileText className="h-6 w-6 text-white" />
                    </div>
                    <h1 className="text-3xl lg:text-4xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 dark:from-gray-100 dark:to-gray-300 bg-clip-text text-transparent">
                      Reports Management
                    </h1>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 text-lg">
                    View, manage, and export laboratory reports with advanced filtering
                  </p>
                </div>

                <div className="lg:w-80">
                  <DateRangeFilterBar
                    rangeOption={rangeOption}
                    setRangeOption={(option) => {
                      setRangeOption(option);
                      setPage(1); // ✅ Reset page on range change
                    }}
                    startDate={startDate}
                    setStartDate={(date) => {
                      setStartDate(date);
                      setPage(1); // ✅ Reset page on start date change
                    }}
                    endDate={endDate}
                    setEndDate={(date) => {
                      setEndDate(date);
                      setPage(1); // ✅ Reset page on end date change
                    }}
                    labTimezone={user?.labTimezone || "Asia/Karachi"}
                  />
                </div>
              </div>
            </div>

            {/* Enhanced Stats Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {statsData.map((stat) => (
                <Card key={stat.label} className={`${stat.bgColor} border-0 shadow-sm hover:shadow-md transition-all duration-200 hover:scale-105`}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <div className={`${stat.iconBg} p-2.5 rounded-xl`}>
                        <stat.icon className={`h-5 w-5 ${stat.labelColor}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium ${stat.labelColor} mb-1`}>
                          {stat.label}
                        </p>
                        <p className={`text-2xl font-bold ${stat.textColor} truncate`}>
                          {stat.value.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Enhanced Action Bar */}
            <Card className="mb-6 shadow-sm border-gray-200 dark:border-gray-700">
              <CardContent className="p-4">
                <div className="flex flex-col lg:flex-row gap-4">
                  {/* View Toggle */}
                  <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                    <Button
                      variant={viewMode === "flat" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("flat")}
                      className="h-9 px-4 transition-all"
                    >
                      <List className="h-4 w-4 mr-2" />
                      List View
                    </Button>
                    <Button
                      variant={viewMode === "grouped" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("grouped")}
                      className="h-9 px-4 transition-all"
                    >
                      <Grid className="h-4 w-4 mr-2" />
                      Patient Groups
                    </Button>
                  </div>

                  <div className="flex-1" />

                  {/* Action Buttons */}
                  <div className="flex gap-3">
                    {selectedReports.length > 0 && (
                      <Badge variant="secondary" className="px-3 py-1">
                        {selectedReports.length} selected
                      </Badge>
                    )}

                    <IfHasPermission permission="print_report">
                      <Button
                        variant="outline"
                        onClick={getBulkActionHandler("print")}
                        disabled={selectedReports.length === 0 || isActionLoading} // ✅ Add loading check
                        className="bg-white hover:bg-gray-50 border-gray-300 shadow-sm transition-all hover:scale-105"
                      >
                        <Printer className="mr-2 h-4 w-4" />
                        Print Selected
                      </Button>
                    </IfHasPermission>

                    <IfHasPermission permission="download_report">
                      <Button
                        onClick={getBulkActionHandler("download")}
                        disabled={selectedReports.length === 0}
                        className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-sm transition-all hover:scale-105"
                      >
                        <ArrowDownToLine className="mr-2 h-4 w-4" />
                        Download Selected
                      </Button>
                    </IfHasPermission>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Enhanced Tabs */}
            <Tabs
              value={currentTab}
              onValueChange={(value) => setCurrentTab(value as Report["status"] | "all")}
              className="space-y-6"
            >
              {/* Enhanced Tabs Header */}
              <Card className="shadow-sm border-gray-200 dark:border-gray-700">
                <CardContent className="p-4">
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    <div className="flex-1 overflow-x-auto">
                      <TabsList className="inline-flex w-max gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
                        <TabsTrigger
                          value="all"
                          className="whitespace-nowrap px-4 py-2 data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:shadow-sm transition-all"
                        >
                          <Filter className="w-4 h-4 mr-2" />
                          All Reports
                        </TabsTrigger>
                        {TABS.map(tabStatus => (
                          <TabsTrigger
                            key={tabStatus}
                            value={tabStatus}
                            className="whitespace-nowrap px-4 py-2 capitalize data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:shadow-sm transition-all"
                          >
                            {getStatusIcon(tabStatus)}
                            <span className="ml-2">{getTabTitle(tabStatus)}</span>
                          </TabsTrigger>
                        ))}
                      </TabsList>
                    </div>

                    <div className="lg:w-80">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          placeholder="Search reports, patients, or tests..."
                          className="pl-9 bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 focus:ring-2 focus:ring-blue-500 transition-all"
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Enhanced Loading State */}
              {isLoading ? (
                <Card className="shadow-sm">
                  <CardContent className="flex flex-col items-center justify-center py-16">
                    <div className="relative">
                      <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                      <FileText className="absolute inset-0 m-auto h-6 w-6 text-blue-600" />
                    </div>
                    <p className="mt-4 text-gray-600 dark:text-gray-400 font-medium">Loading reports...</p>
                    <p className="text-sm text-gray-500 dark:text-gray-500">Please wait while we fetch your data</p>
                  </CardContent>
                </Card>
              ) : (
                <TabsContent value={currentTab} className="space-y-6">
                  <Card className="border-0 shadow-lg overflow-hidden">
                    {/* Enhanced Card Header */}
                    <CardHeader className="pb-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border-b border-gray-200 dark:border-gray-700">
                      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
                        <div>
                          <CardTitle className="text-xl font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                            {getStatusIcon(currentTab !== "all" ? currentTab : "completed")}
                            {getTabTitle(currentTab)} - {viewMode === "flat" ? "List View" : "Patient Groups"}
                          </CardTitle>
                          <CardDescription className="text-gray-600 dark:text-gray-400 mt-1">
                            Showing {reports.length} of {totalCount} reports
                            {viewMode === "grouped" && groupedReports.length > 0 && ` across ${groupedReports.length} patient groups`}
                          </CardDescription>
                        </div>

                        <div className="flex items-center gap-3">
                          <Checkbox
                            id="select-page"
                            checked={reports.length > 0 && reports.every(r =>
                              selectedReports.includes(r._id)
                            )}
                            onCheckedChange={handleTogglePage}
                            disabled={reports.length === 0}
                            className="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
                          />
                          <label htmlFor="select-page" className="text-sm font-medium cursor-pointer text-gray-700 dark:text-gray-300">
                            Select {viewMode === "flat" ? "All" : "All Visible"}
                          </label>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="p-0">
                      {reports.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 bg-gray-50/50 dark:bg-gray-800/50">
                          <div className="text-center max-w-md">
                            <div className="mx-auto w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
                              <FileText className="h-8 w-8 text-gray-400" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
                              No reports found
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-4">
                              {searchQuery || currentTab !== "all"
                                ? "Try adjusting your search or filter criteria to find the reports you're looking for."
                                : `There are no ${currentTab !== "all" ? currentTab.replace("-", " ") : ""} reports available yet.`}
                            </p>
                            {(searchQuery || currentTab !== "all") && (
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setSearchQuery("");
                                  setCurrentTab("all");
                                }}
                                className="mt-2"
                              >
                                Clear Filters
                              </Button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <>
                          {viewMode === "flat" ? <FlatListView /> : <GroupedListView />}
                          <PrintModeDialog
                            open={printDialogOpen}
                            onClose={() => setPrintDialogOpen(false)}
                            onSelect={handlePrintModeSelect}
                          />
                        </>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>
              )}
            </Tabs>

            {/* Enhanced Pagination */}
            <div className="mt-8">
              <Pagination
                page={page}
                pageSize={pageSize}
                total={totalCount}
                onPageChange={(newPage) => {
                  setPage(newPage);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize);
                  setPage(1);
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </IfHasPermission>
  );
}
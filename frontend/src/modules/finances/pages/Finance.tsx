import { useEffect, useMemo, useState } from "react";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import { FinancialOverviewChart } from "@finances/components/FinancialOverviewChart";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Currency,
  AlertCircle,
  PieChart,
  Download,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  FileText,
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  Info
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { TransactionTable } from "@finances/components/TransactionTable";
import { ExpenseTable } from "@finances/components/ExpenseTable";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import MarkAsPaidDialog from "@finances/components/MarkAsPaidDialog";
import LoadingScreen from "@/components/LoadingScreen";
import { DoctorShareView } from "@finances/components/DoctorShareView";
import { useLabFormat } from "@/hooks/useLabFormat";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { useLabBranding } from "@/hooks/useLabBranding";
import { exportFinanceToExcel, exportFinanceToPDF, incomeColumns, expenseColumns, } from "../utils/financeExportUtils";
import { FinanceExportDialog } from "../components/FinanceExportDialog";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { apiClient } from "@/lib/api";

dayjs.extend(isBetween);

export default function Finance() {
  const { formatCurrency, formatDate } = useLabFormat();
  const { user } = useAuth();
  const { toast } = useToast();
  const { timezone: labTimezone = "Asia/Karachi" } = useLabBranding();

  const [rangeOption, setRangeOption] = useState("7days");
  const [startDate, setStartDate] = useState(dayjs().subtract(6, 'day').format("YYYY-MM-DD"));
  const [endDate, setEndDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [markPaidOpen, setMarkPaidOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState<"overview" | "invoices" | "expenses" | "commissions" | "unpaid">("overview");
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const refreshAll = () => setRefreshKey(prev => prev + 1);

  // --- Invoice pagination state ---
  const [allInvoices, setAllInvoices] = useState<any[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [invoicesLoading, setInvoicesLoading] = useState(false);

  const fetchInvoices = async (reset = false) => {
    if (invoicesLoading) return;
    setInvoicesLoading(true);
    try {
      const res = await apiClient.get("/invoices/filter", {
        params: {
          startDate,
          endDate,
          limit: 10,
          cursor: reset ? undefined : cursor
        }
      });
      const { data, pagination } = res.data;
      if (reset) {
        setAllInvoices(data);
      } else {
        setAllInvoices(prev => [...prev, ...data]);
      }
      setCursor(pagination.nextCursor);
      setHasMore(pagination.hasMore);
    } catch (err) {
      console.error(err);
    } finally {
      setInvoicesLoading(false);
    }
  };

  // --- Expense pagination state ---
  const [allExpenses, setAllExpenses] = useState<any[]>([]);
  const [expenseCursor, setExpenseCursor] = useState<string | null>(null);
  const [hasMoreExpenses, setHasMoreExpenses] = useState(true);
  const [expensesLoading, setExpensesLoading] = useState(false);

  const fetchExpenses = async (reset = false) => {
    if (expensesLoading) return;
    setExpensesLoading(true);
    try {
      const res = await apiClient.get("/expenses/by-lab/filter", {
        params: {
          startDate,
          endDate,
          limit: 20,
          cursor: reset ? undefined : expenseCursor
        }
      });
      const { data, pagination } = res.data;
      if (reset) {
        setAllExpenses(data);
      } else {
        setAllExpenses(prev => [...prev, ...data]);
      }
      setExpenseCursor(pagination.nextCursor);
      setHasMoreExpenses(pagination.hasMore);
    } catch (err) {
      console.error(err);
    } finally {
      setExpensesLoading(false);
    }
  };

  // --- Unpaid pagination state ---
  const [unpaidData, setUnpaidData] = useState<any[]>([]);
  const [unpaidCursor, setUnpaidCursor] = useState<string | null>(null);
  const [hasMoreUnpaid, setHasMoreUnpaid] = useState(true);
  const [unpaidLoading, setUnpaidLoading] = useState(false);

  const fetchUnpaid = async (reset = false) => {
    if (unpaidLoading) return;
    setUnpaidLoading(true);
    try {
      const res = await apiClient.get("/invoices/filter", {
        params: {
          startDate,
          endDate,
          limit: 10,
          paymentStatus: "unpaid",
          cursor: reset ? undefined : unpaidCursor
        }
      });
      const { data, pagination } = res.data;
      if (reset) {
        setUnpaidData(data);
      } else {
        setUnpaidData(prev => [...prev, ...data]);
      }
      setUnpaidCursor(pagination.nextCursor);
      setHasMoreUnpaid(pagination.hasMore);
    } catch (err) {
      console.error(err);
    } finally {
      setUnpaidLoading(false);
    }
  };

  // Client-side filtering
  const paidInvoices = useMemo(() =>
    allInvoices.filter(inv =>
      inv.paymentStatus === 'Paid' || inv.paymentStatus === 'Adjusted'
    ),
    [allInvoices]
  );
  const unpaidInvoices = useMemo(() =>
    allInvoices.filter(inv => inv.paymentStatus === 'Unpaid'),
    [allInvoices]
  );

  const partiallyPaidInvoices = useMemo(() =>
    allInvoices.filter(inv => inv.paymentStatus === 'Partially Paid'),
    [allInvoices]
  );

  // Calculations
  const totals = useMemo(() => {
    const income =
      paidInvoices.reduce((s, i) => s + (i.totalAmount || 0), 0) +
      partiallyPaidInvoices.reduce((s, i) => s + (i.paidAmount || 0), 0);

    const unpaid =
      unpaidInvoices.reduce((s, i) => s + (i.totalAmount || 0), 0) +
      partiallyPaidInvoices.reduce(
        (s, i) => s + ((i.totalAmount || 0) - (i.paidAmount || 0)), 0
      );

    const expensesTotal = allExpenses.reduce((s, e) => s + (e.amount || 0), 0);

    const invoiceTotal = allInvoices.reduce((s, i) => s + (i.totalAmount || 0), 0);

    return {
      income,
      unpaid,
      expensesTotal,
      invoiceTotal,
      netProfit: income - expensesTotal,
      collectionRate: invoiceTotal > 0 ? (income / invoiceTotal) * 100 : 100,
    };
  }, [paidInvoices, unpaidInvoices, partiallyPaidInvoices, allExpenses, allInvoices]);

  const { income, unpaid, expensesTotal, invoiceTotal, netProfit, collectionRate } = totals;


  const totalEarning = invoiceTotal; // total billed
  const totalIncome = income;        // collected
  const totalUnpaid = unpaid;
  const totalExpenses = expensesTotal;

  const profitMargin = income > 0 ? (netProfit / income) * 100 : 0;

  const totalInvoicesCount = allInvoices.length;
  const avgInvoiceValue = paidInvoices.length ? totalIncome / paidInvoices.length : 0;

  // Process data for each tab
  const processIncomeData = (invoices: any[]) => {
    return invoices.map((inv) => {
      const testNames = inv?.items?.map((it: any) => it?.testName || it?.name)?.filter(Boolean) || [];
      return {
        ...inv,
        _patientFullName: inv?.patientId?.fullName ?? "-",
        _testsSummary: testNames.join(", "),
        _discountAmount: inv?.discount ?? inv?.discountTotal ?? 0,
      };
    });
  };

  const paidPercent = totalInvoicesCount
    ? (paidInvoices.length / totalInvoicesCount) * 100
    : 0;

  const partialPercent = totalInvoicesCount
    ? (partiallyPaidInvoices.length / totalInvoicesCount) * 100
    : 0;

  const unpaidPercent = totalInvoicesCount
    ? (unpaidInvoices.length / totalInvoicesCount) * 100
    : 0;


  // Enhanced KPI Cards with better visual hierarchy
  const kpiCards = [
    {
      title: "Total Billed",
      subtitle: "Invoices generated",
      value: totalEarning,
      icon: TrendingUp,
      trend: totalIncome > totalExpenses ? "up" : "down",
      color: "blue",
      details: [
        { label: "Invoices", value: totalInvoicesCount },
        { label: "Avg Value", value: formatCurrency(avgInvoiceValue) }
      ]
    },
    {
      title: "Cash Collected",
      subtitle: "Actual payments received",
      value: totalIncome,
      icon: CheckCircle2,
      trend: "up",
      color: "green",
      details: [
        { label: "Paid", value: paidInvoices.length },
        { label: "Rate", value: `${collectionRate.toFixed(0)}%` }
      ]
    },
    {
      title: "Outstanding",
      subtitle: "Pending collections",
      value: totalUnpaid,
      icon: Clock,
      trend: "neutral",
      color: "amber",
      details: [
        { label: "Unpaid", value: unpaidInvoices.length },
        { label: "Partial", value: partiallyPaidInvoices.length }
      ]
    },
    {
      title: "Total Expenses",
      subtitle: "Operating costs",
      value: totalExpenses,
      icon: TrendingDown,
      trend: "down",
      color: "red",
      details: [
        { label: "Entries", value: allExpenses.length },
        { label: "Avg", value: formatCurrency(allExpenses.length ? totalExpenses / allExpenses.length : 0) }
      ]
    },
    // {
    //   title: "Net Profit",
    //   subtitle: "Revenue - Expenses",
    //   value: netProfit,
    //   icon: DollarSign,
    //   trend: netProfit > 0 ? "up" : "down",
    //   color: netProfit > 0 ? "green" : "red",
    //   details: [
    //     { label: "Margin", value: `${profitMargin.toFixed(1)}%` },
    //     { label: "Status", value: netProfit > 0 ? "Profit" : "Loss" }
    //   ]
    // }
  ];

  const handleExportFinance = async (format: "excel" | "pdf", options: any) => {
    const { columns, includePaid, includeUnpaid, includePartial, includeExpenses } = options;

    setExporting(true);
    try {
      // Build payment status filter for backend
      const statuses: string[] = [];
      if (includePaid) statuses.push("Paid", "Adjusted");
      if (includeUnpaid) statuses.push("Unpaid");
      if (includePartial) statuses.push("Partially Paid");

      const res = await apiClient.get("/invoices/export", {
        params: {
          startDate,
          endDate,
          paymentStatuses: statuses.length ? statuses.join(",") : undefined,
          includeExpenses: includeExpenses ? "true" : "false",
        }
      });

      const { invoices: exportInvoices, expenses: exportExpenses, truncated } = res.data;

      if (truncated) {
        toast({
          title: "Export truncated",
          description: "Data exceeded 5000 records. Export contains the most recent records only.",
        });
      }

      let rows: any[] = [];

      // Map invoices to export rows
      rows.push(...exportInvoices.map((inv: any) => ({
        invoiceId: inv.referenceId,
        patient: inv.patientId?.fullName || "-",
        amount: inv.totalAmount,
        paid: inv.paidAmount,
        pending: inv.totalAmount - inv.paidAmount,
        discountType: inv.discountType || "percentage",
        discount: inv.discount || 0,
        fixedDiscount: inv.fixedDiscount || 0,
        discountAmount: inv.discountAmount || 0,
        date: formatDate(inv.createdAt),
        type: 'Invoice',
        category: '-'
      })));

      if (includeExpenses && exportExpenses?.length) {
        rows.push(...exportExpenses.map((e: any) => ({
          invoiceId: e.expenseNumber,
          patient: e.title,
          amount: e.amount,
          paid: e.amount,
          pending: 0,
          discount: null,
          date: formatDate(e.date),
          type: 'Expense',
          category: e.category || 'General'
        })));
      }

      const allColumns = [...columns];
      if (includeExpenses && !allColumns.includes('category')) {
        allColumns.push('category');
      }

      if (rows.length === 0) {
        toast({
          variant: "destructive",
          title: "No data to export",
          description: "Selected filters returned no records.",
        });
        return;
      }

      if (format === "excel") {
        exportFinanceToExcel(rows, allColumns, startDate, endDate, "FINANCE");
      } else {
        exportFinanceToPDF(rows, allColumns, startDate, endDate, "FINANCE", incomeColumns);
      }
    } catch (err) {
      console.error(err);
      toast({
        variant: "destructive",
        title: "Export failed",
        description: "Could not fetch export data. Please try again.",
      });
    } finally {
      setExporting(false);
    }
  };

  // Reset all data on date range or refresh change
  useEffect(() => {
    setCursor(null);
    fetchInvoices(true);

    setExpenseCursor(null);
    fetchExpenses(true);

    setUnpaidCursor(null);
    setUnpaidData([]);
  }, [startDate, endDate, refreshKey]);

  // Lazy load unpaid tab when activated
  useEffect(() => {
    if (activeTab === "unpaid" && unpaidData.length === 0 && !unpaidLoading) {
      fetchUnpaid(true);
    }
  }, [activeTab]);

  if (invoicesLoading && allInvoices.length === 0) {
    return <LoadingScreen />;
  }

  return (
    <IfHasPermission permission="view_finance">
      <div className="animate-fade-in px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Enhanced Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b dark:border-gray-700">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <DollarSign className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Financial Dashboard</h1>
                <p className="text-gray-600 dark:text-gray-400 mt-1">Complete financial overview and analytics</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-3">
            <DateRangeFilterBar
              rangeOption={rangeOption}
              setRangeOption={setRangeOption}
              startDate={startDate}
              setStartDate={setStartDate}
              endDate={endDate}
              setEndDate={setEndDate}
              labTimezone={labTimezone}
              compact
            />
            <IfHasPermission permission="export_finance">
              <div className="flex items-center gap-2">
                <Button onClick={() => setExportDialogOpen(true)} variant="outline">
                  <Download className="h-4 w-4 mr-2" /> Export
                </Button>
                <Button onClick={refreshAll} variant="outline" size="sm">
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </IfHasPermission>
          </div>
        </div>

        {/* Date Range Badge */}
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-gray-500" />
          <Badge variant="outline" className="bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 text-sm px-3 py-1.5">
            {dayjs(startDate).format('MMM DD')} - {dayjs(endDate).format('MMM DD, YYYY')}
          </Badge>
        </div>

        {/* Enhanced KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {kpiCards.map((card, index) => (
            <TooltipProvider key={index}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Card className={`relative overflow-hidden border-l-4 hover:shadow-xl transition-all duration-300 cursor-pointer group dark:bg-gray-800 dark:border-gray-700 ${card.color === "green" ? "border-l-green-500 hover:border-l-green-600" :
                    card.color === "amber" ? "border-l-amber-500 hover:border-l-amber-600" :
                      card.color === "red" ? "border-l-red-500 hover:border-l-red-600" :
                        "border-l-blue-500 hover:border-l-blue-600"
                    }`}>
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{card.title}</p>
                            <Info className="h-3 w-3 text-gray-400" />
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-500">{card.subtitle}</p>
                        </div>
                        <div className={`p-2 rounded-lg transition-colors ${card.color === "green" ? "bg-green-100 dark:bg-green-900/30 group-hover:bg-green-200 dark:group-hover:bg-green-900/50" :
                          card.color === "amber" ? "bg-amber-100 dark:bg-amber-900/30 group-hover:bg-amber-200 dark:group-hover:bg-amber-900/50" :
                            card.color === "red" ? "bg-red-100 dark:bg-red-900/30 group-hover:bg-red-200 dark:group-hover:bg-red-900/50" :
                              "bg-blue-100 dark:bg-blue-900/30 group-hover:bg-blue-200 dark:group-hover:bg-blue-900/50"
                          }`}>
                          <card.icon className={`h-5 w-5 ${card.color === "green" ? "text-green-600 dark:text-green-400" :
                            card.color === "amber" ? "text-amber-600 dark:text-amber-400" :
                              card.color === "red" ? "text-red-600 dark:text-red-400" :
                                "text-blue-600 dark:text-blue-400"
                            }`} />
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-baseline gap-2">
                          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
                            {formatCurrency(card.value)}
                          </h3>
                          {card.trend === "up" && (
                            <ArrowUpRight className="h-4 w-4 text-green-500" />
                          )}
                          {card.trend === "down" && (
                            <ArrowDownRight className="h-4 w-4 text-red-500" />
                          )}
                        </div>

                        <div className="flex items-center justify-between text-xs pt-2 border-t dark:border-gray-700">
                          <span className="text-gray-600 dark:text-gray-400">{card.details[0].label}</span>
                          <span className="font-semibold dark:text-gray-300">{card.details[0].value}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600 dark:text-gray-400">{card.details[1].label}</span>
                          <span className="font-semibold dark:text-gray-300">{card.details[1].value}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-sm">{card.subtitle}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ))}
        </div>

        {/* Quick Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Collection Rate</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{collectionRate.toFixed(1)}%</p>
                </div>
                <Progress value={collectionRate} className="w-16 h-16" />
              </div>
            </CardContent>
          </Card>



          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Avg Invoice</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(avgInvoiceValue)}</p>
                </div>
                <FileText className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full sm:w-auto grid-cols-2 lg:grid-cols-5 gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
            <TabsTrigger value="overview" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md px-3 py-2 text-sm font-medium transition-all">
              <PieChart className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <IfHasPermission permission="view_income">
              <TabsTrigger value="income" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md px-3 py-2 text-sm font-medium transition-all">
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Invoices
              </TabsTrigger>
            </IfHasPermission>
            <IfHasPermission permission="view_expenses">
              <TabsTrigger value="expense" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md px-3 py-2 text-sm font-medium transition-all">
                <TrendingDown className="h-4 w-4 mr-2" />
                Expenses
              </TabsTrigger>
            </IfHasPermission>
            <IfHasPermission permission="view_unpaid">
              <TabsTrigger value="unpaid" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md px-3 py-2 text-sm font-medium transition-all">
                <Clock className="h-4 w-4 mr-2" />
                Unpaid
              </TabsTrigger>
            </IfHasPermission>
            <IfHasPermission permission="view_commissions">
              <TabsTrigger value="commission" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-md px-3 py-2 text-sm font-medium transition-all">
                <Users className="h-4 w-4 mr-2" />
                Commissions
              </TabsTrigger>
            </IfHasPermission>
          </TabsList>

          {/* Chart */}
          <div className="my-6">
            <FinancialOverviewChart
              startDate={startDate}
              endDate={endDate}
              activeTab={activeTab}
              height={350}
            />
          </div>

          {/* Tab Contents */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-6">
                  <h3 className="font-semibold text-lg mb-4 flex items-center gap-2 dark:text-white">
                    <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
                    Revenue Breakdown
                  </h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                        <span className="text-gray-700 dark:text-gray-300 font-medium">Collected</span>
                      </div>
                      <span className="font-bold text-green-600 dark:text-green-400">{formatCurrency(totalIncome)}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-amber-600" />
                        <span className="text-gray-700 dark:text-gray-300 font-medium">Pending</span>
                      </div>
                      <span className="font-bold text-amber-600 dark:text-amber-400">{formatCurrency(totalUnpaid)}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <span className="text-gray-700 dark:text-gray-300 font-medium">Total Invoices</span>
                      </div>
                      <span className="font-bold text-blue-600 dark:text-blue-400">{allInvoices.length}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-6">
                  <h3 className="font-semibold text-lg mb-4 flex items-center gap-2 dark:text-white">
                    <PieChart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    Payment Status
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Fully Paid</span>
                        <span className="text-sm font-semibold dark:text-white">{paidInvoices.length} invoices</span>
                      </div>
                      <Progress value={paidPercent} />
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Partially Paid</span>
                        <span className="text-sm font-semibold dark:text-white">{partiallyPaidInvoices.length} invoices</span>
                      </div>
                      <Progress value={(partiallyPaidInvoices.length / totalInvoicesCount) * 100} className="h-2 bg-amber-200" />
                    </div>
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Unpaid</span>
                        <span className="text-sm font-semibold dark:text-white">{unpaidInvoices.length} invoices</span>
                      </div>
                      <Progress value={(unpaidInvoices.length / totalInvoicesCount) * 100} className="h-2 bg-red-200" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="income" className="space-y-6">
            <IfHasPermission permission="view_income">
              <TransactionTable
                title="Income Transactions"
                data={processIncomeData(paidInvoices)}
                showPatientTestsDiscount={true}
                onSuccess={refreshAll}
              />
            </IfHasPermission>
            {hasMore && (
              <div className="flex justify-center pt-4">
                <Button
                  onClick={() => fetchInvoices()}
                  disabled={invoicesLoading}
                  variant="outline"
                >
                  {invoicesLoading ? "Loading..." : "Load More"}
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="expense" className="space-y-6">
            <IfHasPermission permission="view_expenses">
              <ExpenseTable
                title="Expense Transactions"
                data={allExpenses}
                onSuccess={refreshAll}
              />
            </IfHasPermission>
            {hasMoreExpenses && (
              <div className="flex justify-center pt-4">
                <Button
                  onClick={() => fetchExpenses()}
                  disabled={expensesLoading}
                  variant="outline"
                >
                  {expensesLoading ? "Loading..." : "Load More"}
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="unpaid" className="space-y-6">
            <IfHasPermission permission="view_unpaid">
              <TransactionTable
                title="Unpaid Invoices"
                data={unpaidData}
                tab="unpaid-income"
                onSuccess={() => {
                  refreshAll();
                  setUnpaidCursor(null);
                  fetchUnpaid(true);
                }}
              />
            </IfHasPermission>
            {hasMoreUnpaid && unpaidData.length > 0 && (
              <div className="flex justify-center pt-4">
                <Button
                  onClick={() => fetchUnpaid()}
                  disabled={unpaidLoading}
                  variant="outline"
                >
                  {unpaidLoading ? "Loading..." : "Load More"}
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="commission" className="space-y-6">
            <IfHasPermission permission="view_commissions">
              <DoctorShareView startDate={startDate} endDate={endDate} />
            </IfHasPermission>
          </TabsContent>
        </Tabs>

        {/* Dialog */}
        {selectedInvoiceId && (
          <MarkAsPaidDialog
            invoiceId={selectedInvoiceId}
            open={markPaidOpen}
            onClose={() => setMarkPaidOpen(false)}
            onSuccess={() => {
              refreshAll();
              toast({
                title: "Payment recorded",
                description: "Invoice has been marked as paid successfully."
              });
              setMarkPaidOpen(false);
            }}
          />
        )}
      </div>
      <FinanceExportDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        availableColumns={incomeColumns}
        dataCount={allInvoices.length}
        onExport={handleExportFinance}
        exporting={exporting}
      />
    </IfHasPermission>
  );
}
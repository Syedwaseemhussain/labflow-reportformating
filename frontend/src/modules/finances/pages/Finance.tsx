import { useEffect, useState } from "react";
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
import { useFilteredData } from "@/hooks/useFilteredData";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Banknote,
  CreditCard,
  PieChart,
  Download,
  RefreshCw,
  Currency,
  AlertCircleIcon,
  AlertCircle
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
import { useLocation } from "react-router-dom";
import { exportFinanceToExcel, exportFinanceToPDF, incomeColumns, expenseColumns, } from "../utils/financeExportUtils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FinanceExportDialog } from "../components/FinanceExportDialog";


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
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<"overview" | "invoices" | "expenses" | "commissions" | "unpaid">("overview");
  const [exportDialogOpen, setExportDialogOpen] = useState(false);


  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (['overview', 'income', 'expense', 'commission', 'unpaid'].includes(hash)) {
      setActiveTab(hash);
    }
  }, [location.hash]);

  const refreshAll = () => setRefreshKey(prev => prev + 1);

  // Data fetching for each tab - separate to avoid confusion
  // const { data: overviewInvoices = [], loading: overviewLoading } = useFilteredData("/invoices/filter", {
  //   startDate,
  //   endDate,
  // }, [startDate, endDate, refreshKey]);

  const { data: allInvoices = [], loading: invoicesLoading } = useFilteredData("/invoices/filter", {
    startDate,
    endDate
  }, [startDate, endDate, refreshKey]);

  const { data: expenses = [], loading: expensesLoading } = useFilteredData(
    "/expenses/by-lab",
    { startDate, endDate },
    [startDate, endDate, refreshKey]
  );

  // ✅ CLIENT-SIDE FILTERING
  const paidInvoices = allInvoices.filter(inv => inv.paymentStatus === 'Paid' || inv.paymentStatus === 'Adjusted');
  const unpaidInvoices = allInvoices.filter(inv => inv.paymentStatus === 'Unpaid');
  const partiallyPaidInvoices = allInvoices.filter(inv => inv.paymentStatus === 'Partially Paid');

  // Simple calculations - no complex memo dependencies
  const totalIncome = paidInvoices.reduce((sum, i) => sum + (i.totalAmount || 0), 0)
    + partiallyPaidInvoices.reduce((sum, i) => sum + (i.paidAmount || 0), 0);

  const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  const totalUnpaid = unpaidInvoices.reduce((sum, i) => sum + (i.totalAmount || 0), 0)
    + partiallyPaidInvoices.reduce((sum, i) => sum + ((i.totalAmount || 0) - (i.paidAmount || 0)), 0);

  const totalInvoiceAmount = allInvoices.reduce((sum, i) => sum + (i.totalAmount || 0), 0);
  const collectionRate = totalInvoiceAmount > 0 ? (totalIncome / totalInvoiceAmount) * 100 : 100;
  const totalEarning = totalIncome + totalUnpaid;

  // ✅ CORRECT COUNT (Include partially paid)
  const totalInvoicesCount = allInvoices.length;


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

  const kpiCards = [
    {
      title: "Total Earning",
      value: totalEarning,
      icon: TrendingUp,
      color: "blue",
      description: `${totalInvoicesCount} invoices`,
    },
    {
      title: "Actual Cash",
      value: totalIncome,
      icon: Currency,
      color: "green",
      description: `${paidInvoices.length} collected invoices`,
    },
    {
      title: "Outstanding",
      value: totalUnpaid,
      icon: AlertCircle,
      color: "amber",
      description: `${unpaidInvoices.length + partiallyPaidInvoices.length} pending invoices`,
    },
    {
      title: "Total Expenses",
      value: totalExpenses,
      icon: TrendingDown,
      color: "red",
      description: `${expenses.length} expense entries`,
    },
    {
      title: "Collection Rate",
      value: collectionRate,
      icon: PieChart,
      color: "purple",
      description: "Payment efficiency",
      isPercentage: true
    }
  ];

  const handleExportFinance = (format: "excel" | "pdf", options: any) => {
    const { columns, includePaid, includeUnpaid, includePartial, includeExpenses } = options;

    let rows: any[] = [];

    // Income: Paid + Partially Paid + Unpaid (based on checkboxes)
    if (includePaid) {
      rows.push(...paidInvoices.map(inv => ({
        invoiceId: inv.referenceId,
        patient: inv.patientId?.fullName || "-",
        amount: inv.totalAmount,
        paid: inv.paidAmount,
        pending: inv.totalAmount - inv.paidAmount,
        discount: inv.discount ?? inv.discountPercent ?? inv.discountTotal ?? null,
        date: formatDate(inv.createdAt),
      })));
    }

    if (includePartial) {
      rows.push(...partiallyPaidInvoices.map(inv => ({
        invoiceId: inv.referenceId,
        patient: inv.patientId?.fullName || "-",
        amount: inv.totalAmount,
        paid: inv.paidAmount,
        pending: inv.totalAmount - inv.paidAmount,
        discount: inv.discount ?? inv.discountPercent ?? inv.discountTotal ?? null,
        date: formatDate(inv.createdAt),
      })));
    }

    if (includeUnpaid) {
      rows.push(...unpaidInvoices.map(inv => ({
        invoiceId: inv.referenceId,
        patient: inv.patientId?.fullName || "-",
        amount: inv.totalAmount,
        paid: inv.paidAmount,
        pending: inv.totalAmount - inv.paidAmount,
        discount: inv.discount ?? inv.discountPercent ?? inv.discountTotal ?? null,
        date: formatDate(inv.createdAt),
      })));
    }

    // Expenses (only if checked)
    if (includeExpenses) {
      rows.push(...expenses.map(e => ({
        title: e.title,
        category: e.category,
        expenseAmount: e.amount,
        date: formatDate(e.date),
      })));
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
      exportFinanceToExcel(rows, columns, startDate, endDate, "FINANCE");
    } else {
      exportFinanceToPDF(rows, columns, startDate, endDate, "FINANCE", incomeColumns);
    }
  };



  if (invoicesLoading) return <LoadingScreen />;

  return (
    <IfHasPermission permission="view_finance">
      <div className="animate-fade-in px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Financial Dashboard</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">Track revenue, expenses, and financial performance</p>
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
            <div className="flex items-center gap-2">
              <Button onClick={() => setExportDialogOpen(true)}>
                <Download className="h-4 w-4" /> Export
              </Button>


              <Button onClick={refreshAll} size="sm" className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
            </div>
          </div>
        </div>

        {/* KPI Cards - Dark Theme Fixed */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 p-4">
          {kpiCards.map((card, index) => (
            <Card key={index} className="relative overflow-hidden border-l-4 border-l-blue-500 hover:shadow-lg transition-shadow duration-200 dark:bg-gray-800 dark:border-gray-700">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-2 flex-1">
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{card.title}</p>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                      {card.isPercentage ? `${card.value.toFixed(1)}%` : formatCurrency(card.value)}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">{card.description}</p>
                  </div>
                  <div className={`p-1 rounded-full ${card.color === "green" ? "bg-green-100 dark:bg-green-900/30" :
                    card.color === "amber" ? "bg-amber-100 dark:bg-amber-900/30" :
                      card.color === "red" ? "bg-red-100 dark:bg-red-900/30" :
                        card.color === "purple" ? "bg-purple-100 dark:bg-purple-900/30" :
                          "bg-blue-100 dark:bg-blue-900/30"
                    }`}>
                    <card.icon className={`h-5 w-5 ${card.color === "green" ? "text-green-600 dark:text-green-400" :
                      card.color === "amber" ? "text-amber-600 dark:text-amber-400" :
                        card.color === "red" ? "text-red-600 dark:text-red-400" :
                          card.color === "purple" ? "text-purple-600 dark:text-purple-400" :
                            "text-blue-600 dark:text-blue-400"
                      }`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tabs - Dark Theme Fixed */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <TabsList className="grid w-full sm:w-auto grid-cols-2 lg:grid-cols-5 gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg overflow-x-auto">
              <TabsTrigger
                value="overview"
                className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap"            >
                Overview
              </TabsTrigger>
              <IfHasPermission permission="view_income">
                <TabsTrigger
                  value="income"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Invoices & Payments
                </TabsTrigger>
              </IfHasPermission>
              <IfHasPermission permission="view_expenses">
                <TabsTrigger
                  value="expense"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap"                >
                  Expenses

                </TabsTrigger>
              </IfHasPermission>
              <IfHasPermission permission="view_unpaid">
                <TabsTrigger
                  value="unpaid"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Unpaid
                </TabsTrigger>
              </IfHasPermission>
              <IfHasPermission permission="view_commissions">
                <TabsTrigger
                  value="commission"
                  className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap"                >
                  Dr Commissions
                </TabsTrigger>
              </IfHasPermission>
            </TabsList>

            <Badge variant="outline" className="bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 text-xs sm:text-sm px-3 py-1 self-start sm:self-auto">
              {dayjs(startDate).format('MMM DD')} - {dayjs(endDate).format('MMM DD, YYYY')}
            </Badge>
          </div>

          {/* Chart */}
          <div className="mb-6">
            <FinancialOverviewChart
              startDate={startDate}
              endDate={endDate}
              activeTab={activeTab}
              height={320}
            />
          </div>

          {/* Tab Contents - Dark Theme Fixed */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-6">
                  <h3 className="font-semibold text-lg mb-4 flex items-center gap-2 dark:text-white">
                    <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
                    Revenue Summary
                  </h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b dark:border-gray-600">
                      <span className="text-gray-600 dark:text-gray-400">Total Collected</span>
                      <span className="font-semibold text-green-600 dark:text-green-400">{formatCurrency(totalIncome)}</span>
                    </div>
                    <div className="flex justify-between items-center pb-2 border-b dark:border-gray-600">
                      <span className="text-gray-600 dark:text-gray-400">Pending Collection</span>
                      <span className="font-semibold text-amber-600 dark:text-amber-400">{formatCurrency(totalUnpaid)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 dark:text-gray-400">Total Invoices</span>
                      <span className="font-semibold dark:text-white">{allInvoices.length}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="dark:bg-gray-800 dark:border-gray-700">
                <CardContent className="p-6">
                  <h3 className="font-semibold text-lg mb-4 flex items-center gap-2 dark:text-white">
                    <PieChart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    Performance Metrics
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-2 dark:text-gray-300">
                        <span>Collection Rate</span>
                        <span className="font-semibold">{collectionRate.toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${collectionRate > 80 ? 'bg-green-500 dark:bg-green-400' :
                            collectionRate > 60 ? 'bg-yellow-500 dark:bg-yellow-400' : 'bg-red-500 dark:bg-red-400'
                            }`}
                          style={{ width: `${collectionRate}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-gray-600 dark:text-gray-400">Avg. Invoice Value</span>
                      <span className="font-semibold dark:text-white">
                        {formatCurrency(paidInvoices.length ? totalIncome / paidInvoices.length : 0)}
                      </span>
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
          </TabsContent>

          <TabsContent value="expense" className="space-y-6">
            <IfHasPermission permission="view_expenses">
              <ExpenseTable
                title="Expense Transactions"
                data={expenses}
                onSuccess={refreshAll}
              />
            </IfHasPermission>
          </TabsContent>

          <TabsContent value="unpaid" className="space-y-6">
            <IfHasPermission permission="view_unpaid">
              <TransactionTable
                title="Unpaid Invoices"
                data={[...unpaidInvoices, ...partiallyPaidInvoices]}
                tab="unpaid-income"
                onSuccess={refreshAll}
              />
            </IfHasPermission>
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
      />

    </IfHasPermission>
  );
}
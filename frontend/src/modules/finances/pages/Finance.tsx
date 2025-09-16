import { useState, useEffect, useMemo } from "react";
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
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/use-toast";
import { FinancialOverviewChart } from "@finances/components/FinancialOverviewChart";
import { useFilteredData } from "@/hooks/useFilteredData";
import {
  TrendingUp,
  TrendingDown,
  DollarSign, Banknote,
} from "lucide-react";
import { ExpenseForm } from "@finances/components/ExpenseForm";
import { fetchExpenses } from "@/lib/api/expenses";
import { useAuth } from "@/contexts/AuthContext";
import { TransactionTable } from "@finances/components/TransactionTable";
import { ExpenseTable } from "@finances/components/ExpenseTable";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import MarkAsPaidDialog from "@finances/components/MarkAsPaidDialog"; // ✅ no curly braces
import LoadingScreen from "@/components/LoadingScreen";
import { DoctorShareView } from "@finances/components/DoctorShareView";
import { AddPaymentMethodDialog } from "@finances/components/AddPaymentMethodDialog";
import { useLabFormat } from "@/hooks/useLabFormat";
import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { useLabBranding } from "@/hooks/useLabBranding";

// Extend dayjs
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault('Asia/Karachi'); // Set your appropriate timezone

dayjs.extend(isBetween);

export default function Finance() {
  const { formatCurrency, formatDate } = useLabFormat();
  const { user } = useAuth();
  const { toast } = useToast();

  const [rangeOption, setRangeOption] = useState("7days");
  const [startDate, setStartDate] = useState(dayjs().subtract(6, 'day').format("YYYY-MM-DD"));
  const [endDate, setEndDate] = useState(dayjs().format("YYYY-MM-DD"));
  const { timezone: labTimezone = "Asia/Karachi" } = useLabBranding();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [status, setStatus] = useState("all");
  const [openAddPaymentDialog, setOpenAddPaymentDialog] = useState(false);
  const [markPaidOpen, setMarkPaidOpen] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  const refreshInvoices = () => setRefreshVersion(v => v + 1);

  const { data: expenses = [], loading: loadingExpenses } = useFilteredData(
    "/expenses/by-lab",
    {
      startDate,
      endDate,
    },
    [refreshVersion]
  );

  const { data: invoices = [], loading } = useFilteredData("/invoices/filter", {
    search: searchQuery,
    status,
    startDate,
    endDate,
  }, [refreshVersion]);

  const filteredExpenses = useMemo(() => {
    if (!expenses) return [];

    return expenses.filter((exp) => {
      const matchesSearch =
        !searchQuery ||
        exp.expenseNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.notes?.toLowerCase().includes(searchQuery.toLowerCase());

      const expenseDate = dayjs(exp.date);
      const inRange = expenseDate.isBetween(
        dayjs(startDate).startOf("day"),
        dayjs(endDate).endOf("day"),
        null,
        "[]"
      );

      return matchesSearch && inRange;
    });
  }, [expenses, searchQuery, startDate, endDate]);

  const normalizedExpenses = filteredExpenses.map(exp => ({
    ...exp,
    type: "expense",
    paymentStatus: "paid",
    invoiceNumber: exp.expenseNumber,
    totalAmount: exp.amount,
    createdAt: exp.date || exp.createdAt,
  }));

  const combinedTransactions = useMemo(() => {
    return [...invoices, ...normalizedExpenses];
  }, [invoices, normalizedExpenses]);

  const filteredAllTransactions = useMemo(() => {
    return combinedTransactions.filter((item) => {
      const matchSearch =
        !searchQuery ||
        item.invoiceNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item?.notes?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item?.patientId?.fullName?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus =
        status === "all" || item.paymentStatus?.toLowerCase() === status.toLowerCase();

      const date = dayjs(item.createdAt || item.date);
      const inRange = date.isBetween(
        dayjs(startDate).startOf("day"),
        dayjs(endDate).endOf("day"),
        null,
        "[]"
      );

      return matchSearch && matchStatus && inRange;
    });
  }, [combinedTransactions, searchQuery, status, startDate, endDate]);

  const filteredTransactions = useMemo(() => {
    return invoices.filter((inv) => {
      const matchSearch = !searchQuery ||
        inv.invoiceNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inv.patientId?.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inv.patientId?.contactNumber?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus = status === "all" || inv.paymentStatus?.toLowerCase() === status.toLowerCase();
      return matchSearch && matchStatus;
    });
  }, [invoices, searchQuery, status]);

  const incomeOnly = useMemo(() => filteredTransactions.filter(i => i.paymentStatus?.toLowerCase() === "paid"), [filteredTransactions]);
  const unpaidIncome = useMemo(() => filteredTransactions.filter(
    i => i.paymentStatus?.toLowerCase() !== "paid" && i.type !== "expense"
  ), [filteredTransactions]);

  const totalIncome = incomeOnly.reduce((sum, i) => sum + i.totalAmount, 0);
  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  // ⬇️ add this near other useMemos
  const incomeForTable = useMemo(() => {
    return incomeOnly.map((inv) => {
      const testNames =
        inv?.items?.map((it: any) => it?.testName || it?.name)?.filter(Boolean) ??
        inv?.tests?.map((t: any) => t?.name)?.filter(Boolean) ??
        [];

      const testsSummary = testNames.join(", ");
      const discountAmount =
        inv?.discount ?? inv?.discountTotal ?? inv?.totalDiscount ?? 0;

      return {
        ...inv,
        _patientFullName: inv?.patientId?.fullName ?? "-",
        _testsSummary: testsSummary,
        _discountAmount: discountAmount,
      };
    });
  }, [incomeOnly]);


  const chartData = useMemo(() => {
    const dataMap: Record<string, { income: number, expense: number }> = {};

    invoices.forEach((i) => {
      const date = formatDate(new Date(i.createdAt));
      if (!dataMap[date]) dataMap[date] = { income: 0, expense: 0 };
      if (i.paymentStatus?.toLowerCase() === "paid") {
        dataMap[date].income += i.totalAmount;
      }
    });

    filteredExpenses.forEach((e) => {
      const date = formatDate(new Date(e.createdAt || e.date));
      if (!dataMap[date]) dataMap[date] = { income: 0, expense: 0 };
      dataMap[date].expense += e.amount;
    });

    return Object.entries(dataMap).map(([date, val]) => ({ date, ...val }));
  }, [invoices, filteredExpenses]);

  if (loading) return <LoadingScreen />;

  return (
    <IfHasPermission permission="view_finance">
      <div className="animate-fade-in px-2 sm:px-4 md:px-6 lg:px-8">
        <DateRangeFilterBar
          rangeOption={rangeOption}
          setRangeOption={setRangeOption}
          startDate={startDate}
          setStartDate={setStartDate}
          endDate={endDate}
          setEndDate={setEndDate}
          labTimezone={labTimezone}
        />

        <div className="grid gap-4 md:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 mb-6">

          <IfHasPermission permission="view_income">
            <Card>
              <CardContent className="p-5 flex items-center gap-3">
                <div className="p-2 rounded-full bg-green-100"><TrendingUp className="text-green-600" /></div>
                <div>
                  <p>Total Income</p>
                  <h2 className="text-2xl font-bold">{formatCurrency(totalIncome)}</h2>
                  <p className="text-sm text-muted-foreground">{incomeOnly.length} payments</p>
                </div>
              </CardContent>
            </Card>
          </IfHasPermission>

          <IfHasPermission permission="view_expenses">
            <Card>
              <CardContent className="p-5 flex items-center gap-3">
                <div className="p-2 rounded-full bg-red-100"><TrendingDown className="text-red-600" /></div>
                <div>
                  <p>Total Expenses</p>
                  <h2 className="text-2xl font-bold">{formatCurrency(totalExpenses)}</h2>
                  <p className="text-sm text-muted-foreground">{expenses.length} entries</p>
                </div>
              </CardContent>
            </Card>
          </IfHasPermission>

          <IfHasPermission permission="view_income">
            <Card>
              <CardContent className="p-5 flex items-center gap-3">
                <div className="p-2 rounded-full bg-blue-100"><Banknote className="text-blue-600" /></div>
                <div>
                  <p>Net Balance</p>
                  <h2 className="text-2xl font-bold">{formatCurrency(totalIncome - totalExpenses)}</h2>
                  <p className="text-sm text-muted-foreground">{invoices.length} total</p>
                </div>
              </CardContent>
            </Card>
          </IfHasPermission>
        </div>


        {/* Financial Chart - Now using the same date range */}
        <FinancialOverviewChart
          data={chartData}
          startDate={startDate}
          endDate={endDate}
        />


        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
          <TabsList className="flex flex-wrap gap-2 overflow-x-auto">
            <TabsTrigger value="all">All</TabsTrigger>

            <IfHasPermission permission="view_income">
              <TabsTrigger value="income">Income</TabsTrigger>
            </IfHasPermission>

            <IfHasPermission permission="view_expenses">
              <TabsTrigger value="expense">Expenses</TabsTrigger>
            </IfHasPermission>
            <IfHasPermission permission="view_commissions">
              <TabsTrigger value="commission">Dr Commission</TabsTrigger>
            </IfHasPermission>

            <IfHasPermission permission="view_unpaid">
              <TabsTrigger value="unpaid-income">Unpaid</TabsTrigger>
            </IfHasPermission>

          </TabsList>

          <TabsContent value="all">
            <TransactionTable title="All Transactions" data={filteredAllTransactions} />
          </TabsContent>

          <TabsContent value="income">
            <IfHasPermission permission="view_income">
              <TransactionTable
                title="Income Transactions"
                data={incomeForTable}
                showPatientTestsDiscount
              />
            </IfHasPermission>
          </TabsContent>

          <TabsContent value="unpaid-income">
            <TransactionTable
              key={`unpaid-${refreshVersion}`}
              title="Unpaid Income"
              data={unpaidIncome}
              tab="unpaid-income"
              onSuccess={() => {
                refreshInvoices();
                toast({ title: "Invoice updated", description: "Data has been refreshed." });
                setActiveTab("unpaid-income");
              }}
            />
          </TabsContent>

          <TabsContent value="expense">

            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">Expense Transactions</h2>
            </div>
            <ExpenseTable
              title="Expense Transactions"
              data={filteredExpenses}
              onSuccess={() => setRefreshVersion(v => v + 1)}
            />

          </TabsContent>

          <TabsContent value="commission">
            <DoctorShareView startDate={startDate} endDate={endDate} />
          </TabsContent>
        </Tabs>

        {selectedInvoiceId && (
          <MarkAsPaidDialog
            invoiceId={selectedInvoiceId}
            open={markPaidOpen}
            onClose={() => setMarkPaidOpen(false)}
            onSuccess={(paymentData) => {
              refreshInvoices();
              toast({ title: "Invoice updated", description: "Data has been refreshed." });
              setMarkPaidOpen(false);
            }}
          />
        )}
      </div>
    </IfHasPermission>
  );
}

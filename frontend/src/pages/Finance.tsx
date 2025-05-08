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
import { FinancialOverviewChart } from "@/components/finance/FinancialOverviewChart";
import { useFilteredInvoices } from "@/hooks/useFilteredInvoices";
import { format } from "date-fns";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
} from "lucide-react";
import { ExpenseForm } from "@/components/finance/ExpenseForm";
import { fetchExpenses } from "@/lib/api/expenses";
import { useAuth } from "@/contexts/AuthContext";
import { TransactionTable } from "@/components/finance/TransactionTable";
import { ExpenseTable } from "@/components/finance/ExpenseTable";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import {MarkAsPaidDialog} from "@/components/finance/MarkAsPaidDialog"; // ✅ no curly braces
import PaymentMethodsView  from "@/components/finance/PaymentMethodsView";
import { BankCardManagement } from "@/components/finance/BankCardManagement";
import {usePaymentMethods} from "@/hooks/usePaymentMethods";
import {useBankCards} from "@/hooks/useBankCards";
import {DoctorShareView} from "@/components/finance/DoctorShareView"
import {AddPaymentMethodDialog} from "@/components/finance/AddPaymentMethodDialog"
import {useLabFormat} from "@/hooks/useLabFormat";

const formatDateForAPI = (date: string | Date) => {
  const parsed = new Date(date);
  return isNaN(parsed.getTime()) ? undefined : format(parsed, "yyyy-MM-dd");
};
//const formatCurrency = (amount: number | undefined | null) => `$${(amount ?? 0).toFixed(2)}`;


export default function Finance() {

  const { methods, loading: methodsLoading, toggleMethod, addMethod } = usePaymentMethods();
  const { cards, loading: cardsLoading, toggleCard, addCard } = useBankCards();
  const {formatCurrency } =useLabFormat();

  const { user } = useAuth();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [rangeOption, setRangeOption] = useState("7days");
  const [startDate, setStartDate] = useState(() => {
    const today = new Date();
    today.setDate(today.getDate() - 6);
    return today.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState(() => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    return today.toISOString().split("T")[0];
  });
  const [status, setStatus] = useState("all");
  const [expenses, setExpenses] = useState<any[]>([]);
  const [openAddPaymentDialog, setOpenAddPaymentDialog] = useState(false);


  useEffect(() => {
    if (user?.labId) fetchAndSetExpenses();
  }, [user]);

  const fetchAndSetExpenses = async () => {
    const data = await fetchExpenses();
    setExpenses(data);
  };

  const { invoices = [], loading } = useFilteredInvoices({
    search: searchQuery,
    status,
    startDate: formatDateForAPI(startDate),
    endDate: formatDateForAPI(endDate),
  });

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
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  const chartData = useMemo(() => {
    const dataMap: Record<string, { income: number, expense: number }> = {};

    invoices.forEach((i) => {
      const date = format(new Date(i.createdAt), "dd MMM");
      if (!dataMap[date]) dataMap[date] = { income: 0, expense: 0 };
      if (i.paymentStatus?.toLowerCase() === "paid") {
        dataMap[date].income += i.totalAmount;
      }
    });

    expenses.forEach((e) => {
      const date = format(new Date(e.createdAt || e.date), "dd MMM");
      if (!dataMap[date]) dataMap[date] = { income: 0, expense: 0 };
      dataMap[date].expense += e.amount;
    });

    return Object.entries(dataMap).map(([date, val]) => ({ date, ...val }));
  }, [invoices, expenses]);

  if (loading) return <div className="text-center py-20">Loading...</div>;

  return (
    <div className="animate-fade-in">
      <DateRangeFilterBar
        rangeOption={rangeOption}
        setRangeOption={setRangeOption}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
      />

      <div className="grid gap-6 md:grid-cols-3 mb-6">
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
        <Card>
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2 rounded-full bg-blue-100"><DollarSign className="text-blue-600" /></div>
            <div>
              <p>Net Balance</p>
              <h2 className="text-2xl font-bold">{formatCurrency(totalIncome - totalExpenses)}</h2>
              <p className="text-sm text-muted-foreground">{invoices.length} total</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <FinancialOverviewChart data={chartData} />

      <Tabs defaultValue="all" className="mt-6">
        <TabsList className="flex flex-wrap gap-2">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="income">Income</TabsTrigger>
          <TabsTrigger value="expense">Expenses</TabsTrigger>
          <TabsTrigger value="commission">Dr Commission</TabsTrigger>
          <TabsTrigger value="unpaid-income">Unpaid</TabsTrigger>
          <TabsTrigger value="payment-methods">Payment Methods</TabsTrigger>
          <TabsTrigger value="bank-card-management">Bank Card Management</TabsTrigger>

        </TabsList>

        <TabsContent value="all">
          <TransactionTable title="All Transactions" data={filteredTransactions} />
        </TabsContent>
        <TabsContent value="income">
          <TransactionTable title="Income Transactions" data={incomeOnly} />
        </TabsContent>
        <TabsContent value="unpaid-income">
          <TransactionTable
            title="Unpaid Income"
            data={unpaidIncome}
            tab="unpaid-income"
            onSuccess={() => {
              fetchAndSetExpenses();
              refetch(); // ✅ from useFilteredInvoices
            }}
          />
        </TabsContent>



        <TabsContent value="expense">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Expense Transactions</h2>
            <ExpenseForm onSuccess={fetchAndSetExpenses} />
          </div>
          <ExpenseTable title="Expense Transactions" data={expenses} />
        </TabsContent>
        <TabsContent value="commission">
                 {<DoctorShareView />}
        </TabsContent>

        <TabsContent value="payment-methods">
                  <PaymentMethodsView />
        </TabsContent>

        <TabsContent value="bank-card-management">
                  <BankCardManagement />
        </TabsContent>

      </Tabs>
    </div>
  );
}

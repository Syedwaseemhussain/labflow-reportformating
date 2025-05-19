//src/pages/Finance.tsx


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
import { useFilteredData } from "@/hooks/useFilteredData";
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
import MarkAsPaidDialog from "@/components/finance/MarkAsPaidDialog"; // ✅ no curly braces
import PaymentMethodsView  from "@/components/finance/PaymentMethodsView";
import { BankCardManagement } from "@/components/finance/BankCardManagement";
import {usePaymentMethods} from "@/hooks/usePaymentMethods";
import {useBankCards} from "@/hooks/useBankCards";
import {DoctorShareView} from "@/components/finance/DoctorShareView"
import {AddPaymentMethodDialog} from "@/components/finance/AddPaymentMethodDialog"
import {useLabFormat} from "@/hooks/useLabFormat";
import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

// Extend dayjs
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.tz.setDefault('Asia/Karachi'); // Set your appropriate timezone

dayjs.extend(isBetween);

export default function Finance() {

  const { methods, loading: methodsLoading, toggleMethod, addMethod } = usePaymentMethods();
  const { cards, loading: cardsLoading, toggleCard, addCard } = useBankCards();
  const {formatCurrency, formatDate } =useLabFormat();

  const { user } = useAuth();
  const { toast } = useToast();

     const [rangeOption, setRangeOption] = useState("7days");
     const [startDate, setStartDate] = useState(dayjs().subtract(6, 'day').format("YYYY-MM-DD"));
     const [endDate, setEndDate] = useState(dayjs().format("YYYY-MM-DD"));



  const [searchQuery, setSearchQuery] = useState("");

  const [status, setStatus] = useState("all");
  const [openAddPaymentDialog, setOpenAddPaymentDialog] = useState(false);
  const [markPaidOpen, setMarkPaidOpen] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);



   // Update your useFilteredData call for expenses
   // Update your useFilteredData call for expenses
   const { data: expenses = [], loading: loadingExpenses } = useFilteredData("/expenses/by-lab", {
     labId: user?.labId,
     startDate: dayjs(startDate).startOf('day').toISOString(), // Convert to ISO string at start of day
     endDate: dayjs(endDate).endOf('day').toISOString(), // Convert to ISO string at end of day
   });

   const { data: invoices = [], loading } = useFilteredData("/invoices/filter", {
    search: searchQuery,
    status,
    startDate,
    endDate,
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

  const filteredExpenses = useMemo(() => {
    return expenses.filter(exp => {
      // Date filtering (already handled by backend, but adding client-side as fallback)
      const expenseDate = dayjs(exp.date || exp.createdAt);
      const isInDateRange = expenseDate.isBetween(
        dayjs(startDate),
        dayjs(endDate),
        'day',
        '[]'
      );

      const matchSearch =
        !searchQuery ||
        exp.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.notes?.toLowerCase().includes(searchQuery.toLowerCase());

      return isInDateRange && matchSearch;
    });
  }, [expenses, searchQuery, startDate, endDate]);


  const incomeOnly = useMemo(() => filteredTransactions.filter(i => i.paymentStatus?.toLowerCase() === "paid"), [filteredTransactions]);
  const unpaidIncome = useMemo(() => filteredTransactions.filter(
    i => i.paymentStatus?.toLowerCase() !== "paid" && i.type !== "expense"
  ), [filteredTransactions]);

  const totalIncome = incomeOnly.reduce((sum, i) => sum + i.totalAmount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  const chartData = useMemo(() => {
    const dataMap: Record<string, { income: number, expense: number }> = {};

    invoices.forEach((i) => {
      const date = formatDate(new Date(i.createdAt));
      if (!dataMap[date]) dataMap[date] = { income: 0, expense: 0 };
      if (i.paymentStatus?.toLowerCase() === "paid") {
        dataMap[date].income += i.totalAmount;
      }
    });

    expenses.forEach((e) => {
      const date = formatDate(new Date(e.createdAt || e.date));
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
              toast({ title: "Invoice updated", description: "Data has been refreshed." });
            }}
          />
        </TabsContent>



        <TabsContent value="expense">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">Expense Transactions</h2>
          </div>
          <ExpenseTable title="Expense Transactions" data={filteredExpenses} />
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


        {selectedInvoiceId && (
            <MarkAsPaidDialog
              invoiceId={selectedInvoiceId}
              open={markPaidOpen}
              onClose={() => setMarkPaidOpen(false)}
              onSuccess={() => {
                toast({ title: "Invoice updated", description: "Data has been refreshed." });
                setMarkPaidOpen(false);  // ✅ Close dialog
              }}
            />
          )}
    </div>
  );
}

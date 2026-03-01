import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import MarkAsPaidDialog from "@finances/components/MarkAsPaidDialog";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useLabFormat } from "@/hooks/useLabFormat";
import InvoiceDialog from "@/modules/finances/components/InvoiceDialog";
import { apiClient } from "@/lib/api";
import { Loader2, FileText } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

const formatDate = (date: string) => {
  try {
    return format(new Date(date), "dd MMM yyyy");
  } catch {
    return "—";
  }
};

type Txn = {
  testIds: any;
  discountType?: "percentage" | "fixed";
  discount?: number;        // percentage
  fixedDiscount?: number;   // fixed amount
  discountAmount?: number;
  subtotal: any;
  _id: string;
  invoiceNumber?: string;
  referenceId?: string;
  createdAt?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  bankName?: string;
  totalAmount?: number;
  paidAmount?: number;
  patientId?: {
    _id?: string;
    fullName?: string;
    patientId?: string;
    gender?: string;
    contactNumber?: string;
    dateOfBirth?: string | null;
    age?: string;
  };
  description?: string;
  type?: "income" | "expense";
  _patientFullName?: string;
  _testsSummary?: string;
  _discountAmount?: number;
};

export const TransactionTable = ({
  title,
  data,
  tab,
  onSuccess,
  showPatientTestsDiscount = false,
}: {
  title: string;
  data: Txn[];
  tab?: string;
  onSuccess?: () => void;
  showPatientTestsDiscount?: boolean;
}) => {
  const { formatCurrency } = useLabFormat();
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null);
  const [invoiceDialogOpen, setInvoiceDialogOpen] = useState(false);
  const [loadingInvoiceId, setLoadingInvoiceId] = useState<string | null>(null);

  const handleViewInvoice = async (inv: Txn) => {
    if (!inv) return;

    setLoadingInvoiceId(inv._id);

    try {
      let testArray: any[] = [];
      let patientData: any = inv.patientId || {};

      // ✅ Fetch all tests for this patient
      if (inv.patientId?._id) {
        const res = await apiClient.get(`/patient-test/by-patient/${inv.patientId._id}`);
        const allTests = res.data || [];

        // If backend populates "patient", use that (it contains full data)
        if (allTests.length > 0 && allTests[0].patient) {
          patientData = allTests[0].patient;
        }

        // ✅ Filter only invoice tests
        const invoiceTestIds = inv.testIds?.map((t: any) =>
          typeof t === "string" ? t : t._id
        ) || [];


        testArray = allTests
          .filter((t: any) => invoiceTestIds.includes(t._id))
          .map((t: any, i: number) => ({
            id: t._id,
            name: t.testName || t.test?.testName || `Test ${i + 1}`,
            price: t.price || t.test?.price || 0,
            status: t.status || "completed",
            cancelled: (t.status || "").toLowerCase().trim() === "cancelled",
            category: t.test?.testCategory || "General",
          }));

        // If no tests found, create fallback
        if (testArray.length === 0 && invoiceTestIds.length > 0) {
          testArray = invoiceTestIds.map((testId: string, index: number) => ({
            id: testId,
            name: `Test ${index + 1}`,
            price: 0,
            status: "completed",
            category: "General",
          }));
        }
      }

      // Fallback if no patient ID or tests
      if (testArray.length === 0) {
        testArray = [{
          id: inv._id,
          name: "Laboratory Tests",
          price: inv.totalAmount || 0,
          status: "completed",
          category: "General",
        }];
      }

      // ✅ Calculate subtotal excluding cancelled tests
      // const validTestsTotal = testArray
      //   .filter(t => (t.status || "").toLowerCase().trim() !== "cancelled")
      //   .reduce((sum, t) => sum + (t.price || 0), 0);

      // const discountAmount = (validTestsTotal * (inv.discount || 0)) / 100;

      // const finalTotal = validTestsTotal - discountAmount;




      // ✅ Calculate age dynamically
      // const calculateAge = (dob: string | null) => {
      //   if (!dob) return "N/A";
      //   try {
      //     const diff = Date.now() - new Date(dob).getTime();
      //     return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25)) + " yrs";
      //   } catch {
      //     return "N/A";
      //   }
      // };

      // ✅ Build Invoice Data
      const invoiceData = {
        invoice: {
          _id: inv._id,
          invoiceNumber: inv.invoiceNumber || "N/A",
          referenceId: inv.referenceId || "N/A",
          createdAt: inv.createdAt,
          subtotal: inv.subtotal || 0,
          discountType: inv.discountType || "percentage",
          discount: inv.discount || 0,
          fixedDiscount: inv.fixedDiscount || 0,
          discountAmount: inv.discountAmount || 0,
          totalAmount: inv.totalAmount || 0,
          paidAmount: inv.paidAmount || 0,
          paymentStatus: inv.paymentStatus || "Unpaid",
          paymentMethod: inv.paymentMethod || "N/A",
          bankName: inv.bankName || "N/A",
        },
        patient: {
          _id: patientData._id || inv.patientId?._id || "N/A",
          patientId: patientData.patientId || inv.patientId?.patientId || "N/A",
          fullName: patientData.fullName || inv.patientId?.fullName || "Unknown",
          gender: patientData.gender || inv.patientId?.gender || "Unknown",
          contactNumber: patientData.contactNumber || inv.patientId?.contactNumber || "N/A",
          dateOfBirth: patientData.dateOfBirth || inv.patientId?.dateOfBirth || null,
          age: patientData.age
            || inv.patientId?.age
            || "-",
        },
        tests: testArray,
      };

      setSelectedInvoice(invoiceData);
      setInvoiceDialogOpen(true);

    } catch (error) {
      console.error("❌ Failed to load invoice details:", error);
      toast({
        title: "Error",
        description: "Failed to load invoice details",
        variant: "destructive",
      });
    } finally {
      setLoadingInvoiceId(null);
    }
  };

  const handleCloseInvoice = () => {
    setInvoiceDialogOpen(false);
    setTimeout(() => setSelectedInvoice(null), 300);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-xl flex items-center gap-2">
          <FileText className="h-5 w-5 text-blue-600" />
          {title}
        </CardTitle>
        <CardDescription>
          Showing {data?.length || 0} {title.toLowerCase()}
          {data?.length !== 1 ? 's' : ''}
        </CardDescription>
      </CardHeader>

      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[150px]">Invoice #</TableHead>
                <TableHead className="w-[100px]">Date</TableHead>
                <TableHead className="min-w-[200px] max-w-[300px]">
                  {showPatientTestsDiscount ? "Patient / Tests" : "Description"}
                </TableHead>
                <TableHead className="w-[100px]">Payment Method</TableHead>
                <TableHead className="w-[100px]">Bank</TableHead>
                <TableHead className="w-[120px]">Status</TableHead>
                <TableHead className="w-[130px] text-right">Amount</TableHead>
                <TableHead className="w-[150px]">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {(!data || data.length === 0) ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="h-12 w-12 text-gray-300" />
                      <p className="text-lg font-medium">No transactions found</p>
                      <p className="text-sm">There are no {title.toLowerCase()} to display</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                data.map((inv) => {
                  const status = inv.paymentStatus || "Unpaid";
                  const statusLc = status.toLowerCase().trim();
                  const isPaid = statusLc === "paid";
                  const isPartial = statusLc === "partially paid";
                  const isExpense = inv.type === "expense";

                  const remainingAmount = Math.max((inv.totalAmount || 0) - (inv.paidAmount || 0), 0);
                  const paidAmount = inv.paidAmount || 0;

                  return (
                    <TableRow key={inv._id} className="group hover:bg-muted/50 transition-colors">
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span className="text-sm">{inv.invoiceNumber || "—"}</span>
                          {inv.referenceId && (
                            <span className="text-xs text-muted-foreground">Ref: {inv.referenceId}</span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        <span className="text-sm whitespace-nowrap">
                          {inv.createdAt ? formatDate(inv.createdAt) : "—"}
                        </span>
                      </TableCell>

                      <TableCell>
                        {showPatientTestsDiscount ? (
                          <div className="min-w-[200px] max-w-[320px]">
                            <div className="font-medium text-sm">
                              {inv._patientFullName ?? inv.patientId?.fullName ?? "—"}
                            </div>

                            {!!inv._testsSummary && (
                              <div className="text-xs text-muted-foreground truncate mt-1">
                                {inv._testsSummary}
                              </div>
                            )}

                            {(
                              (inv.discountType === "fixed" && (inv.fixedDiscount ?? 0) > 0) ||
                              (inv.discountType === "percentage" && (inv.discount ?? 0) > 0)
                            ) && (
                                <div className="mt-1">
                                  <Badge variant="outline" className="text-xs">
                                    {inv.discountType === "fixed"
                                      ? `Discount: Rs. ${formatCurrency(inv.discountAmount)}`
                                      : `Discount: ${inv.discount}%`
                                    }
                                  </Badge>
                                </div>
                              )}


                            {isPartial && (
                              <div className="mt-1 flex gap-1">
                                <Badge variant="outline" className="bg-blue-50 text-blue-700 text-xs px-2 py-0">
                                  Paid: {formatCurrency(paidAmount)}
                                </Badge>
                                <Badge variant="outline" className="bg-orange-50 text-orange-700 text-xs px-2 py-0">
                                  Due: {formatCurrency(remainingAmount)}
                                </Badge>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm">{inv.patientId?.fullName || inv.description || "—"}</span>
                        )}
                      </TableCell>

                      <TableCell>
                        <span className="text-sm capitalize">{inv.paymentMethod || "N/A"}</span>
                      </TableCell>

                      <TableCell>
                        <span className="text-sm">{inv.bankName || "—"}</span>
                      </TableCell>

                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-xs font-medium ${isPaid
                            ? "bg-green-100 text-green-800 border-green-200"
                            : isPartial
                              ? "bg-orange-100 text-orange-800 border-orange-200"
                              : statusLc === 'cancelled'
                                ? "bg-gray-100 text-gray-600 border-gray-300"
                                : statusLc === 'adjusted'
                                  ? "bg-blue-100 text-blue-800 border-blue-200"
                                  : "bg-red-100 text-red-800 border-red-200"
                            }`}
                        >
                          {status}
                          {statusLc === 'cancelled' && ' ❌'}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right font-medium">
                        <span className={
                          isExpense
                            ? "text-red-600"
                            : statusLc === 'cancelled'
                              ? "text-gray-500 line-through"
                              : isPaid
                                ? "text-green-600"
                                : isPartial
                                  ? "text-orange-600"
                                  : statusLc === 'adjusted'
                                    ? "text-blue-600"
                                    : "text-red-600"
                        }>
                          {isExpense
                            ? `- ${formatCurrency(inv.totalAmount)}`
                            : statusLc === 'cancelled'
                              ? `Cancelled (${formatCurrency(inv.totalAmount)})`
                              : isPaid
                                ? `+ ${formatCurrency(inv.totalAmount)}`
                                : isPartial
                                  ? `- ${formatCurrency(remainingAmount)}`
                                  : statusLc === 'adjusted'
                                    ? `Adjusted (${formatCurrency(inv.totalAmount)})`
                                    : `- ${formatCurrency(inv.totalAmount)}`
                          }
                        </span>
                      </TableCell>

                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleViewInvoice(inv)}
                            disabled={loadingInvoiceId === inv._id}
                            className="flex items-center gap-1 text-xs h-8"
                          >
                            {loadingInvoiceId === inv._id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <FileText className="h-3 w-3" />
                            )}
                            {loadingInvoiceId === inv._id ? "Loading..." : "Invoice"}
                          </Button>

                          {tab === "unpaid-income" && statusLc !== 'cancelled' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedInvoiceId(inv._id)}
                              className="text-xs h-8"
                            >
                              Mark Paid
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>

      {/* Invoice Dialog */}
      {selectedInvoice && (
        <InvoiceDialog
          open={invoiceDialogOpen}
          onClose={handleCloseInvoice}
          invoice={selectedInvoice.invoice}
          patient={selectedInvoice.patient}
          tests={selectedInvoice.tests}
          showCloseConfirm={false}
        />
      )}

      {/* Mark as Paid Dialog */}
      {selectedInvoiceId && (
        <MarkAsPaidDialog
          invoiceId={selectedInvoiceId}
          open={true}
          onClose={() => setSelectedInvoiceId(null)}
          onSuccess={() => {
            onSuccess?.();
            setSelectedInvoiceId(null);
            toast({
              title: "Success",
              description: "Invoice marked as paid successfully",
            });
          }}
        />
      )}
    </Card>
  );
};
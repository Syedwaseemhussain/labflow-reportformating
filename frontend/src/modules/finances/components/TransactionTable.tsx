import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import MarkAsPaidDialog from "@finances/components/MarkAsPaidDialog";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useLabFormat } from "@/hooks/useLabFormat";

const formatDate = (date: string) => {
  try {
    return format(new Date(date), "dd MMM yyyy");
  } catch {
    return "—";
  }
};

type Txn = {
  _id: string;
  invoiceNumber?: string;
  createdAt?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  bankName?: string;
  totalAmount?: number;
  paidAmount?: number;
  patientId?: { fullName?: string };
  description?: string;

  // normalized for "All" tab handling
  type?: "income" | "expense";

  // enriched fields for income table
  _patientFullName?: string;
  _testsSummary?: string;     // comma-separated tests
  _discountAmount?: number;   // number > 0 if any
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


  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Showing {title.toLowerCase()}</CardDescription>
      </CardHeader>

      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>{showPatientTestsDiscount ? "Patient / Tests" : "Description"}</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Bank</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              {tab === "unpaid-income" && <TableHead>Action</TableHead>}
            </TableRow>
          </TableHeader>

          <TableBody>
            {(!data || data.length === 0) ? (
              <TableRow>
                <TableCell colSpan={tab === "unpaid-income" ? 8 : 7} className="text-center text-muted-foreground">
                  No transactions found.
                </TableCell>
              </TableRow>
            ) : (
              data.map((inv) => {
                const status = inv.paymentStatus || "Unpaid";
                const statusLc = status.toLowerCase().trim();
                const isPaid = statusLc === "paid";
                const isPartial = statusLc === "partially paid";
                const isExpense = inv.type === "expense";

                // ✅ Calculate remaining amount for partial payments
                const remainingAmount = Math.max((inv.totalAmount || 0) - (inv.paidAmount || 0), 0);
                const paidAmount = inv.paidAmount || 0;

                return (
                  <TableRow key={inv._id}>
                    <TableCell className="whitespace-nowrap">{inv.invoiceNumber || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {inv.createdAt ? formatDate(inv.createdAt) : "—"}
                    </TableCell>

                    {/* Patient / Tests / Discount (conditional) */}
                    <TableCell>
                      {showPatientTestsDiscount ? (
                        <div className="min-w-[220px] max-w-[480px]">
                          <div className="font-medium">
                            {inv._patientFullName ?? inv.patientId?.fullName ?? "—"}
                          </div>

                          {!!inv._testsSummary && (
                            <div
                              className="text-xs text-muted-foreground truncate max-w-[420px]"
                              title={inv._testsSummary}
                            >
                              {inv._testsSummary}
                            </div>
                          )}

                          {!!inv._discountAmount && inv._discountAmount > 0 && (
                            <div className="mt-1">
                              <Badge variant="outline">
                                Discount: {inv._discountAmount} %
                              </Badge>
                            </div>
                          )}

                          {/* ✅ SHOW PARTIAL PAYMENT DETAILS */}
                          {isPartial && (
                            <div className="mt-1 flex gap-2 text-xs">
                              <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                Paid: {formatCurrency(paidAmount)}
                              </Badge>
                              <Badge variant="outline" className="bg-orange-50 text-orange-700">
                                Due: {formatCurrency(remainingAmount)}
                              </Badge>
                            </div>
                          )}

                          {/* ✅ SHOW CANCELLATION INFO - MOVED INSIDE PATIENT/TESTS SECTION */}
                          {statusLc === 'cancelled' && (
                            <div className="mt-1">
                              <Badge variant="outline" className="bg-gray-100 text-gray-600 text-xs">
                                All Tests Cancelled
                              </Badge>
                            </div>
                          )}

                          {/* ✅ SHOW ADJUSTMENT INFO - MOVED INSIDE PATIENT/TESTS SECTION */}
                          {statusLc === 'adjusted' && (
                            <div className="mt-1">
                              <Badge variant="outline" className="bg-blue-100 text-blue-700 text-xs">
                                Tests Adjusted
                              </Badge>
                            </div>
                          )}
                        </div>
                      ) : (
                        inv.patientId?.fullName || inv.description || "—"
                      )}
                    </TableCell>

                    <TableCell className="whitespace-nowrap">{inv.paymentMethod || "N/A"}</TableCell>
                    <TableCell className="whitespace-nowrap">{inv.bankName || "—"}</TableCell>

                    {/* ✅ STATUS BADGE - FIXED INDENTATION */}
                    <TableCell className="whitespace-nowrap">
                      <Badge
                        variant="outline"
                        className={`${isPaid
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

                    {/* ✅ AMOUNT DISPLAY - FIXED LOGIC */}
                    <TableCell className="text-right font-medium whitespace-nowrap">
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

                    {tab === "unpaid-income" && (
                      <TableCell>
                        {statusLc !== 'cancelled' ? (
                          <>
                            <MarkAsPaidDialog
                              invoiceId={inv._id}
                              open={selectedInvoiceId === inv._id}
                              onClose={() => setSelectedInvoiceId(null)}
                              onSuccess={() => {
                                onSuccess?.();
                                setSelectedInvoiceId(null);
                              }}
                            />
                            <Button variant="outline" size="sm" onClick={() => setSelectedInvoiceId(inv._id)}>
                              Mark as Paid
                            </Button>
                          </>
                        ) : (
                          <Badge variant="outline" className="bg-gray-100 text-gray-500 text-xs">
                            Cancelled
                          </Badge>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import MarkAsPaidDialog from "@finances/components/MarkAsPaidDialog";
import { useState } from "react";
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
                const statusLc = status.toLowerCase();
                const isPaid = statusLc === "paid";
                const isPartial = statusLc === "partially paid";
                const isExpense = inv.type === "expense";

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
                        </div>
                      ) : (
                        inv.patientId?.fullName || inv.description || "—"
                      )}
                    </TableCell>

                    <TableCell className="whitespace-nowrap">{inv.paymentMethod || "N/A"}</TableCell>
                    <TableCell className="whitespace-nowrap">{inv.bankName || "—"}</TableCell>

                    <TableCell className="whitespace-nowrap">
                      <Badge
                        variant="outline"
                        className={`${
                          isPaid
                            ? "bg-green-100 text-green-800 border-green-200"
                            : isPartial
                            ? "bg-yellow-100 text-yellow-800 border-yellow-200"
                            : "bg-red-100 text-red-800 border-red-200"
                        }`}
                      >
                        {status}
                      </Badge>
                    </TableCell>

                    <TableCell className="text-right font-medium whitespace-nowrap">
                      <span className={isExpense ? "text-red-600" : (isPaid ? "text-green-600" : "text-red-600")}>
                        {isExpense
                          ? `- ${formatCurrency(inv.totalAmount)}`
                          : (isPaid
                              ? `+ ${formatCurrency(inv.totalAmount)}`
                              : `- ${formatCurrency(Math.max((inv.totalAmount || 0) - (inv.paidAmount || 0), 0))}`
                            )
                        }
                      </span>
                    </TableCell>

                    {tab === "unpaid-income" && (
                      <TableCell>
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

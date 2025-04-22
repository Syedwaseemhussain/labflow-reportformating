import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { MarkAsPaidDialog } from "@/components/finance/MarkAsPaidDialog";

const formatCurrency = (amount: number | undefined | null) =>
  `$${(amount ?? 0).toFixed(2)}`;

const formatDate = (date: string) => format(new Date(date), "dd MMM yyyy");

export const TransactionTable = ({
  title,
  data,
  tab,
  onSuccess,
}: {
  title: string;
  data: any[];
  tab?: string;
  onSuccess?: () => void;
}) => {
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
              <TableHead>Description</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Bank</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              {tab === "unpaid-income" && <TableHead>Action</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground">
                  No transactions found.
                </TableCell>
              </TableRow>
            ) : (
              data.map((inv) => {
                const status = inv.paymentStatus || "Unpaid";
                const isPaid = status.toLowerCase() === "paid";

                return (
                  <TableRow key={inv._id}>
                    <TableCell>{inv.invoiceNumber}</TableCell>
                    <TableCell>{formatDate(inv.createdAt)}</TableCell>
                    <TableCell>{inv.patientId?.fullName || inv.description || "—"}</TableCell>
                    <TableCell>{inv.paymentMethod || "N/A"}</TableCell>
                    <TableCell>{inv.bankName || "—"}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`${
                          isPaid
                            ? "bg-green-100 text-green-800 border-green-200"
                            : status === "Partially Paid"
                            ? "bg-yellow-100 text-yellow-800 border-yellow-200"
                            : "bg-red-100 text-red-800 border-red-200"
                        }`}
                      >
                        {status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      <span className={isPaid ? "text-green-600" : "text-red-600"}>
                        {isPaid ? "+" : "-"} {formatCurrency(inv.totalAmount || inv.amount)}
                      </span>
                    </TableCell>
                    {tab === "unpaid-income" && (
                      <TableCell>
                        <MarkAsPaidDialog invoiceId={inv._id} onSuccess={onSuccess} />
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

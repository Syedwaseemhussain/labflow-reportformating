import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { format } from "date-fns";
import { useLabFormat } from "@/hooks/useLabFormat";


const formatDate = (date: string) =>
  date ? format(new Date(date), "dd MMM yyyy") : "—";

/*const formatCurrency = (amount: number | undefined | null) =>
  `$${(amount ?? 0).toFixed(2)}`; */

export const ExpenseTable = ({
  title,
  data,
}: {
  title: string;
  data: any[];
}) => {
    const { formatCurrency} = useLabFormat();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>Showing expense transactions</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Method</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length > 0 ? (
              data.map((exp) => (
                <TableRow key={exp._id}>
                  <TableCell>{exp.expenseNumber || "—"}</TableCell>
                  <TableCell>{formatDate(exp.date)}</TableCell>
                  <TableCell>{exp.notes || "—"}</TableCell>
                  <TableCell>{exp.category || "—"}</TableCell>
                  <TableCell>{exp.paymentMethod || "—"}</TableCell>
                  <TableCell className="text-right text-red-600 font-semibold">
                    - {formatCurrency(exp.amount)}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  No expense records found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

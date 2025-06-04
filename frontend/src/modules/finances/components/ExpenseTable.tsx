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
import { ExpenseForm } from "./ExpenseForm";



const formatDate = (date: string) =>
  date ? format(new Date(date), "dd MMM yyyy") : "—";

/*const formatCurrency = (amount: number | undefined | null) =>
  `$${(amount ?? 0).toFixed(2)}`; */

export const ExpenseTable = ({
  title,
  data,
   onSuccess,
}: {
  title: string;
  data: any[];
  onSuccess?: () => void;
}) => {
    const { formatCurrency} = useLabFormat();
  return (

    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>Showing expense transactions</CardDescription>
          </div>
          <ExpenseForm onSuccess={onSuccess} />

        </div>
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
             [...data]
               .sort((a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime())
               .map((exp) => (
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

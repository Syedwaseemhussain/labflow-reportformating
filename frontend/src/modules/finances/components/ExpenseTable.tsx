import { useState, useEffect } from "react";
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import { Separator } from "@/components/ui/separator";
import { format } from "date-fns";
import { Pencil, PenLine, User, Clock, ArrowRight } from "lucide-react";
import { useLabFormat } from "@/hooks/useLabFormat";
import { ExpenseForm } from "./ExpenseForm";
import { EditExpenseDialog } from "./EditExpenseDialog";
import dayjs from "dayjs";

const formatDateShort = (date: string) =>
  date ? format(new Date(date), "dd MMM yyyy") : "—";

export const ExpenseTable = ({
  title,
  data,
  onSuccess,
}: {
  title: string;
  data: any[];
  onSuccess?: () => void;
}) => {
  const { formatCurrency } = useLabFormat();
  const [editingExpense, setEditingExpense] = useState<any>(null);

  // Sync editingExpense with fresh data after list refresh
  useEffect(() => {
    if (editingExpense) {
      const fresh = data.find((e) => e._id === editingExpense._id);
      if (fresh) {
        setEditingExpense(fresh);
      }
    }
  }, [data]);

  const sortedData = [...data].sort(
    (a, b) => new Date(b.date || b.createdAt).getTime() - new Date(a.date || a.createdAt).getTime()
  );

  return (
    <>
      <Card className="dark:bg-gray-800 dark:border-gray-700">
        <CardHeader>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <CardTitle className="dark:text-white">{title}</CardTitle>
              <CardDescription>
                {data.length} expense record{data.length !== 1 ? "s" : ""}
              </CardDescription>
            </div>
            <ExpenseForm onSuccess={onSuccess} />
          </div>
        </CardHeader>

        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[130px]">ID</TableHead>
                  <TableHead className="w-[110px]">Date</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead className="w-[100px]">Category</TableHead>
                  <TableHead className="w-[110px]">Method</TableHead>
                  <TableHead className="text-right w-[110px]">Amount</TableHead>
                  <TableHead className="w-[60px] text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedData.length > 0 ? (
                  sortedData.map((exp) => {
                    const hasEdits = exp.editHistory && exp.editHistory.length > 0;

                    return (
                      <TableRow key={exp._id} className="group">
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {exp.expenseNumber || "—"}
                        </TableCell>
                        <TableCell className="text-sm">{formatDateShort(exp.date)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-medium dark:text-gray-200 truncate max-w-[200px]">
                              {exp.title || "—"}
                            </span>
                            {hasEdits && (
                              <EditHistoryHover editHistory={exp.editHistory} />
                            )}
                          </div>
                          {exp.notes && (
                            <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[250px]">
                              {exp.notes}
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs font-normal">
                            {exp.category || "—"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {exp.paymentMethod || "—"}
                        </TableCell>
                        <TableCell className="text-right text-red-600 dark:text-red-400 font-semibold text-sm">
                          - {formatCurrency(exp.amount)}
                        </TableCell>
                        <TableCell className="text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => setEditingExpense(exp)}
                          >
                            <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                      No expense records found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <EditExpenseDialog
        open={!!editingExpense}
        onOpenChange={(v) => { if (!v) setEditingExpense(null); }}
        expense={editingExpense}
        onSuccess={onSuccess}
      />
    </>
  );
};

/**
 * Hover-based edit history indicator.
 * Shows an amber "edited" pill — on hover, displays who edited, when, why,
 * and what fields changed. Supports multiple edits with scrollable list.
 */
function EditHistoryHover({ editHistory }: { editHistory: any[] }) {
  return (
    <HoverCard openDelay={200} closeDelay={100}>
      <HoverCardTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-0.5 px-1.5 py-0 h-5 rounded-full border border-amber-200 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 text-[10px] font-medium hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors cursor-default"
        >
          <PenLine className="h-2.5 w-2.5" />
          edited
        </button>
      </HoverCardTrigger>
      <HoverCardContent
        align="start"
        side="bottom"
        className="w-80 p-0 dark:bg-gray-900 dark:border-gray-700"
      >
        {/* Header */}
        <div className="px-3.5 py-2.5 bg-amber-50 dark:bg-amber-900/15 border-b border-amber-100 dark:border-amber-800/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <PenLine className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                Edit History
              </span>
            </div>
            <Badge
              variant="outline"
              className="text-[10px] px-1.5 py-0 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400"
            >
              {editHistory.length} edit{editHistory.length > 1 ? "s" : ""}
            </Badge>
          </div>
        </div>

        {/* Entries — most recent first */}
        <div className="max-h-56 overflow-y-auto">
          {[...editHistory].reverse().map((entry: any, i: number) => (
            <div key={i}>
              {i > 0 && <Separator className="dark:bg-gray-800" />}
              <div className="px-3.5 py-3 space-y-1.5">
                {/* Who + When */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <User className="h-3 w-3 text-gray-400 dark:text-gray-500 shrink-0" />
                    <span className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                      {entry.editedByName || "Unknown"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Clock className="h-2.5 w-2.5 text-gray-400" />
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                      {entry.editedAt ? dayjs(entry.editedAt).format("DD MMM, hh:mm A") : "—"}
                    </span>
                  </div>
                </div>

                {/* Reason */}
                <p className="text-[11px] text-gray-600 dark:text-gray-400 leading-relaxed pl-[18px]">
                  &ldquo;{entry.reason}&rdquo;
                </p>

                {/* Changed fields with old → new style */}
                {entry.previousValues && Object.keys(entry.previousValues).length > 0 && (
                  <div className="flex flex-wrap gap-1 pl-[18px] pt-0.5">
                    {Object.entries(entry.previousValues).map(([field, oldVal]) => (
                      <span
                        key={field}
                        className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"
                      >
                        <span className="font-medium text-gray-700 dark:text-gray-300">{field}</span>
                        <ArrowRight className="h-2 w-2" />
                        <span className="line-through opacity-60">
                          {String(oldVal).length > 12 ? String(oldVal).slice(0, 12) + "…" : String(oldVal)}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}

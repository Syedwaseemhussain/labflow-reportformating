import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AuditLogEntry } from "../api/auditApi";

interface AuditLogTableProps {
  data: AuditLogEntry[];
  total: number;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  loading?: boolean;
}

const ACTION_LABELS: Record<string, string> = {
  LAB_STATUS_CHANGE: "Status Change",
  BILLING_CHANGE: "Billing Change",
  PLAN_CHANGE: "Plan Change",
  LAB_CREATED: "Lab Created",
  LAB_DELETED: "Lab Deleted",
};

const ACTION_COLORS: Record<string, string> = {
  LAB_STATUS_CHANGE: "bg-blue-100 text-blue-800",
  BILLING_CHANGE: "bg-purple-100 text-purple-800",
  PLAN_CHANGE: "bg-orange-100 text-orange-800",
  LAB_CREATED: "bg-green-100 text-green-800",
  LAB_DELETED: "bg-red-100 text-red-800",
};

function formatDetails(entry: AuditLogEntry): string {
  if (!entry.details || Object.keys(entry.details).length === 0) return "-";

  if (entry.action === "LAB_STATUS_CHANGE") {
    const { previousStatus, newStatus } = entry.details;
    return `${previousStatus || "?"} → ${newStatus || "?"}`;
  }

  if (entry.action === "PLAN_CHANGE" && entry.details.billingUpdates?.plan) {
    return `Plan: ${entry.details.billingUpdates.plan}`;
  }

  if (entry.action === "LAB_CREATED") {
    return `Plan: ${entry.details.plan || "-"}, Owner: ${entry.details.ownerEmail || "-"}`;
  }

  if (entry.action === "LAB_DELETED") {
    return `Code: ${entry.details.shortCode || "-"}`;
  }

  return JSON.stringify(entry.details).slice(0, 80);
}

export function AuditLogTable({
  data,
  total,
  page,
  totalPages,
  onPageChange,
  loading,
}: AuditLogTableProps) {
  return (
    <div className="space-y-4">
      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[160px]">Date</TableHead>
              <TableHead className="w-[140px]">Action</TableHead>
              <TableHead>Target Lab</TableHead>
              <TableHead>Details</TableHead>
              <TableHead>Performed By</TableHead>
              <TableHead>Reason</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  Loading...
                </TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No audit logs found.
                </TableCell>
              </TableRow>
            ) : (
              data.map((entry) => (
                <TableRow key={entry._id}>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {new Date(entry.createdAt).toLocaleString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge className={ACTION_COLORS[entry.action] || "bg-gray-100 text-gray-800"}>
                      {ACTION_LABELS[entry.action] || entry.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium">{entry.targetName}</TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                    {formatDetails(entry)}
                  </TableCell>
                  <TableCell className="text-sm">{entry.performedByName || "-"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                    {entry.reason || "-"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(page - 1) * 20 + 1}-{Math.min(page * 20, total)} of {total} entries
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

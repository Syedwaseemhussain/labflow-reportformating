import React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ArrowDownToLine,
  FileText,
  Printer,
  Share2,
  Eye,
  CalendarRange,
  MoreVertical,
  AlertCircle, // ✅ Payment status ke liye icon add karen
} from "lucide-react";
import { useLabFormat } from "@/hooks/useLabFormat";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useIsMobile } from "@/hooks/use-mobile";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { getStatusColor } from "../../utils/reportStatus";
import { PaymentStatusBadge } from "./PaymentStatusBadge";
import {
  canAccessReport,
  canViewReport,
} from "@/modules/labs/utils/reportAccessPolicy";

interface Report {
  _id: string;
  patientTest?: {
    _id: string;
    patient?: { fullName?: string; patientId?: string };
    test?: { testName?: string; testType?: string };
  } | null;
  reportedBy?: { name?: string; email?: string; role?: { name?: string } };
  createdAt: string;
  status: "pending" | "in-progress" | "completed" | "approved";
  // ✅ Payment Status Properties Add Karen
  paymentStatus?: "paid" | "unpaid" | "partial";
  paidAmount?: number;
  totalAmount?: number;
  referenceId?: string;
}

interface ReportItemProps {
  report: Report;
  referenceId?: string;
  isSelected: boolean;
  onToggleSelection: (id: string) => void;
  onAction: (action: string, report: Report) => void;
  index: number;
  getStatusColor: (status?: string) => string;
}

export const ReportItem = React.memo(
  ({
    report,
    isSelected,
    onToggleSelection,
    onAction,
    index,
    getStatusColor,
  }: ReportItemProps) => {
    const { formatDate, requireReportApproval  } = useLabFormat();
    const isMobile = useIsMobile();

    const patientName = report.patientTest?.patient?.fullName ?? "Unnamed";
    const patientId = report.patientTest?.patient?.patientId ?? "ID-Unknown";
    const testName = report.patientTest?.test?.testName ?? "Unknown Test";
    const testType = report.patientTest?.test?.testType ?? "No Type";

    const reportedByName =
      report.reportedBy?.role?.name === "doctor" && report.reportedBy?.name
        ? `Dr. ${report.reportedBy.name}`
        : report.reportedBy?.name || report.reportedBy?.email || " ";

    const commonButtonClass = "h-9 w-9 rounded-full hover:bg-muted transition-colors";
    const commonDropdownItemClass = "flex items-center gap-2 cursor-pointer";
    const canView = canViewReport(report, requireReportApproval);
    const canExport = canAccessReport(report, requireReportApproval);

    const actionButtons = (
      <>
        <IfHasPermission permission="view_reports">
          <Button
            variant="ghost"
            size="icon"
            className={commonButtonClass}
            onClick={() => canView && onAction("view", report)}
            title="View Report"
            disabled={!canView}
          >
            <Eye className="h-4 w-4" />
          </Button>
        </IfHasPermission>

        <IfHasPermission permission="download_report">
          <Button
            variant="ghost"
            size="icon"
            className={commonButtonClass}
            onClick={() => canExport && onAction("download", report)}
            title="Download Report"
            disabled={!canExport}
          >
            <ArrowDownToLine className="h-4 w-4" />
          </Button>
        </IfHasPermission>

        <IfHasPermission permission="print_report">
          <Button
            variant="ghost"
            size="icon"
            className={commonButtonClass}
            onClick={() => canExport && onAction("print", report)}
            title="Print Report"
            disabled={!canExport}
          >
            <Printer className="h-4 w-4" />
          </Button>
        </IfHasPermission>

        <IfHasPermission permission="share_report">
          <Button
            variant="ghost"
            size="icon"
            className={commonButtonClass}
            onClick={() => canExport && onAction("share", report)}
            title="Share Report"
            disabled={!canExport}
          >
            <Share2 className="h-4 w-4" />
          </Button>
        </IfHasPermission>
      </>
    );

    const actionDropdown = (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={commonButtonClass}
            aria-label="More actions"
            title="More actions"
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end">
          <DropdownMenuItem
            className={commonDropdownItemClass}
            onClick={() => onAction("view", report)}
            disabled={!canView}
          >
            <Eye className="h-4 w-4" /> View
          </DropdownMenuItem>
          <DropdownMenuItem
            className={commonDropdownItemClass}
            onClick={() => onAction("download", report)}
            disabled={!canExport}
          >
            <ArrowDownToLine className="h-4 w-4" /> Download
          </DropdownMenuItem>
          <DropdownMenuItem
            className={commonDropdownItemClass}
            onClick={() => onAction("print", report)}
            disabled={!canExport}
          >
            <Printer className="h-4 w-4" /> Print
          </DropdownMenuItem>
          <DropdownMenuItem
            className={commonDropdownItemClass}
            onClick={() => onAction("share", report)}
            disabled={!canExport}
          >
            <Share2 className="h-4 w-4" /> Share
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );

    return (
      <div
        className={`flex flex-col md:flex-row md:items-center md:justify-between px-4 py-3 transition-colors hover:bg-muted/50 ${index % 2 === 0 ? "bg-card" : "bg-muted"
          }`}
      >
        {/* Patient Info + Test */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
          <div className="flex items-start sm:items-center gap-3 shrink-0">
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => onToggleSelection(report._id)}
              className="data-[state=checked]:bg-lab-blue data-[state=checked]:border-lab-blue"
            />
            <div className="bg-gradient-to-br from-lab-blue to-lab-teal p-3 rounded-lg text-white shrink-0">
              <FileText className="h-5 w-5" />
            </div>
          </div>

          <div className="flex flex-col gap-1 w-full">
            <div className="font-semibold text-foreground">{patientName}</div>
            <div className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              <span className="text-lab-blue">{patientId}</span>

              {/* ✅ REFERENCE ID */}
              {report.referenceId && (
                <span className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 px-2 py-1 rounded text-xs border border-purple-200 dark:border-purple-700 font-medium">
                  Ref: {report.referenceId}
                </span>
              )}

              {/* ✅ PAYMENT STATUS - Sirf unpaid/partial mein show hoga */}
              <PaymentStatusBadge
                paymentStatus={report.paymentStatus}
                paidAmount={report.paidAmount}
                totalAmount={report.totalAmount}
              />

              <Badge
                variant="outline"
                className="border-blue-300 text-blue-800 text-[11px]"
              >
                {testName}
              </Badge>
              <Badge
                variant="outline"
                className="border-teal-300 text-teal-800 text-[11px]"
              >
                {testType}
              </Badge>
            </div>
            {report.reportedBy && (
              <span className="text-xs text-muted-foreground">Reported by: {reportedByName}</span>
            )}
          </div>
        </div>

        {/* Date, Status, Actions */}
        <div className="flex flex-col sm:flex-row flex-wrap items-center gap-2 mt-3 sm:mt-0 w-full sm:w-auto">
          <div className="flex items-center text-sm text-muted-foreground whitespace-nowrap">
            <CalendarRange className="mr-1.5 h-4 w-4" />
            {formatDate(report.createdAt)}
          </div>

          <Badge
            variant="outline"
            className={`${getStatusColor(
              report.status
            )} px-3 py-1 uppercase text-xs font-semibold tracking-wider`}
          >
            {report.status}
          </Badge>

          <div className="flex flex-wrap items-center gap-1">
            {actionButtons}
          </div>
        </div>
      </div>
    );
  }
);

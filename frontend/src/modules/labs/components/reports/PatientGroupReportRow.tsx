import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Printer,
    ArrowDownToLine,
    Eye,
} from "lucide-react";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { getStatusIcon, getStatusColor } from "../../utils/reportStatus";
import { PaymentStatusBadge } from "./PaymentStatusBadge";
import {
    canAccessReport,
    canViewReport,
} from "@/modules/labs/utils/reportAccessPolicy";
import { useLabFormat } from "@/hooks/useLabFormat";

interface Report {
    _id: string;
    status: "pending" | "in-progress" | "completed" | "approved";
    paymentStatus?: "paid" | "unpaid" | "partial";
    paidAmount?: number;
    totalAmount?: number;
    patientTest?: {
        test?: {
            testName?: string;
            testType?: string;
        };
    };
    reportedBy?: {
        name?: string;
    };
}

interface Props {
    report: Report;
    isSelected: boolean;
    onToggleSelection: (id: string) => void;
    onAction: (action: "print" | "download" | "view", report: Report) => void;
}

export default function PatientGroupReportRow({
    report,
    isSelected,
    onToggleSelection,
    onAction,
}: Props) {
    const { requireReportApproval } = useLabFormat();
    const canView = canViewReport(report, requireReportApproval);
    const canExport = canAccessReport(report, requireReportApproval);

    return (
        <div className="
      flex items-center gap-4 p-3 pl-16
      border-t border-border
      hover:bg-muted/40
      transition-colors
    ">
            {/* Selection */}
            <Checkbox
                checked={isSelected}
                onCheckedChange={() => onToggleSelection(report._id)}
            />

            {/* Test Info */}
            <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-foreground truncate">
                    {report.patientTest?.test?.testName || "Unknown Test"}
                </div>

                <div className="flex flex-wrap gap-2 mt-1 items-center">

                    <PaymentStatusBadge
                        paymentStatus={report.paymentStatus}
                        paidAmount={report.paidAmount}
                        totalAmount={report.totalAmount}
                    />

                    <Badge
                        className={`text-xs flex gap-1 capitalize ${getStatusColor(
                            report.status
                        )}`}
                    >
                        {getStatusIcon(report.status)}
                        {report.status.replace("-", " ")}
                    </Badge>

                    {report.patientTest?.test?.testType && (
                        <Badge variant="outline" className="text-xs">
                            {report.patientTest.test.testType}
                        </Badge>
                    )}

                    <div className="text-xs text-muted-foreground mt-1">
                        Reported by: {report.reportedBy?.name || "Lab Tech"}
                    </div>
                </div>
            </div>

            {/* Actions */}
            <div className="flex gap-1">
                <IfHasPermission permission="print_report">
                    <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => canExport && onAction("print", report)}
                        className="
              h-8 w-8
              text-primary
              hover:bg-muted
              dark:hover:bg-muted/60
            "
                        title="Print report"
                        disabled={!canExport}
                    >
                        <Printer className="h-3.5 w-3.5" />
                    </Button>

                </IfHasPermission>

                <IfHasPermission permission="download_report">

                    <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => canExport && onAction("download", report)}
                        className="
              h-8 w-8
              text-emerald-600 dark:text-emerald-400
              hover:bg-muted
              dark:hover:bg-muted/60
            "
                        title="Download report"
                        disabled={!canExport}
                    >
                        <ArrowDownToLine className="h-3.5 w-3.5" />
                    </Button>

                </IfHasPermission>

                <IfHasPermission permission="view_reports">

                    <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => canView && onAction("view", report)}
                        className="
              h-8 w-8
              text-muted-foreground
              hover:text-foreground
              hover:bg-muted
              dark:hover:bg-muted/60
            "
                        title="View report"
                        disabled={!canView}
                    >
                        <Eye className="h-3.5 w-3.5" />
                    </Button>

                </IfHasPermission>
            </div>
        </div>
    );
}


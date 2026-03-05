import dayjs from "dayjs";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
    Printer, ArrowDownToLine, Share, ChevronDown, Users, Calendar
} from "lucide-react";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { getStatusIcon, getStatusColor } from "../../utils/reportStatus";
import { PaymentStatusBadge } from "./PaymentStatusBadge";
import { canAccessReport } from "@/modules/labs/utils/reportAccessPolicy";
import { useLabFormat } from "@/hooks/useLabFormat";

export interface GroupedReports {
    patientId: string;
    patientName: string;
    date: string;
    reports: {
        _id: string;
        status: "pending" | "in-progress" | "completed" | "approved";
        referenceId?: string;
        paymentStatus?: "paid" | "unpaid" | "partial";
    }[];
}

interface Props {
    group: GroupedReports;
    isExpanded: boolean;
    allSelected: boolean;
    someSelected: boolean;

    onToggleExpand: () => void;
    onToggleSelect: () => void;
    onPrint?: () => void;
    onDownload?: () => void;
    onShare?: () => void;
}


export default function PatientReportGroup({
    group,
    isExpanded,
    allSelected,
    someSelected,
    onToggleExpand,
    onToggleSelect,
    onPrint,
    onDownload,
    onShare,
}: Props) {

    const { requireReportApproval } = useLabFormat();
    const referenceId = group.reports[0]?.referenceId;
    const statuses = Array.from(new Set(group.reports.map(r => r.status)));

    const paymentConfig = useMemo(() => {
        const statuses = group.reports
            .map(r => r.paymentStatus)
            .filter(Boolean);

        if (statuses.includes("unpaid")) return "unpaid";
        if (statuses.includes("partial")) return "partial";
        return null;
    }, [group.reports]);

    const readyReports = useMemo(
        () =>
            group.reports.filter((r) =>
                canAccessReport(r, requireReportApproval)
            ),
        [group.reports, requireReportApproval]
    );

    const hasReadyReports = readyReports.length > 0;

    return (
        <div className="
      rounded-lg overflow-hidden
      bg-card
      border border-border
      shadow-sm
    ">

            {/* GROUP HEADER */}
            <div
                className="
          flex items-center gap-4 px-4 py-3
          bg-muted/40 dark:bg-muted/30
          border-b border-border
        "
            >
                <Checkbox
                    checked={
                        allSelected ? true : someSelected ? "indeterminate" : false
                    }
                    onCheckedChange={onToggleSelect}
                />

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onToggleExpand}
                    className="hover:bg-muted"
                >
                    <ChevronDown
                        className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-0" : "-rotate-90"
                            }`}
                    />
                </Button>

                <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="
            w-9 h-9 rounded-full
            bg-primary/10
            flex items-center justify-center
          ">
                        <Users className="h-5 w-5 text-primary" />
                    </div>

                    <div className="min-w-0">
                        {/* TOP ROW */}
                        <div className="flex flex-wrap gap-2 items-center">
                            <span className="font-semibold text-base text-foreground truncate">
                                {group.patientName}
                            </span>

                            {referenceId && (
                                <Badge
                                    variant="outline"
                                    className="text-xs"
                                >
                                    Ref: {referenceId}
                                </Badge>
                            )}

                            <Badge variant="outline" className="text-xs">
                                ID: {group.patientId}
                            </Badge>

                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Calendar className="h-3 w-3" />
                                {dayjs(group.date).format("DD MMM YYYY")}
                            </span>
                        </div>

                        {/* STATUS ROW */}
                        <div className="flex flex-wrap gap-2 mt-1">
                            <Badge variant="secondary" className="text-xs">
                                {group.reports.length} Reports
                            </Badge>

                            {paymentConfig && (
                                <PaymentStatusBadge paymentStatus={paymentConfig} />
                            )}

                            {statuses.map(status => (
                                <Badge
                                    key={status}
                                    className={`text-xs flex gap-1 capitalize ${getStatusColor(status)}`}
                                >
                                    {getStatusIcon(status)}
                                    {status}
                                </Badge>
                            ))}
                        </div>
                    </div>
                </div>

                {/* ACTIONS */}
                <div className="flex gap-1">
                    <IfHasPermission permission="print_report">
                        <Button
                            size="icon"
                            variant="ghost"
                            onClick={onPrint}
                            disabled={!hasReadyReports}
                            className="hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
                            title={
                                hasReadyReports
                                    ? "Print reports"
                                    : "Reports must be completed/approved before printing"
                            }
                        >
                            <Printer className="h-4 w-4 text-primary" />
                        </Button>
                    </IfHasPermission>

                    <IfHasPermission permission="download_report">
                        <Button
                            size="icon"
                            variant="ghost"
                            disabled={!hasReadyReports}
                            onClick={onDownload}
                            className="hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
                            title={
                                hasReadyReports
                                    ? "Download reports"
                                    : "Reports must be completed/approved before download"
                            }
                        >
                            <ArrowDownToLine className="h-4 w-4 text-emerald-500" />
                        </Button>
                    </IfHasPermission>

                    <IfHasPermission permission="share_report">
                        <Button
                            size="icon"
                            variant="ghost"
                            disabled={!hasReadyReports}
                            onClick={onShare}
                            className="hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed"
                            title={
                                hasReadyReports
                                    ? "Share reports"
                                    : "Reports must be completed/approved before sharing"
                            }
                        >
                            <Share className="h-4 w-4 text-violet-500" />
                        </Button>
                    </IfHasPermission>
                </div>
            </div>
        </div >
    );
}

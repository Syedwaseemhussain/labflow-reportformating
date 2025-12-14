import dayjs from "dayjs";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
    Printer,
    ArrowDownToLine,
    Share,
    ChevronDown,
    Users,
    Calendar,
    FileText,
    Clock,
    CheckCircle,
    AlertCircle
} from "lucide-react";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { getStatusIcon, getStatusColor } from "../../utils/reportStatus";
import { PaymentStatusBadge } from "./PaymentStatusBadge";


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
    onPrint: () => void;
    onDownload: () => void;
    onShare: () => void;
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
    onShare
}: Props) {

    const referenceId = group.reports[0]?.referenceId;
    const statuses = Array.from(new Set(group.reports.map(r => r.status)));

    const paymentConfig = (() => {
        const statuses = group.reports
            .map(r => r.paymentStatus?.toLowerCase());

        if (statuses.includes("unpaid")) return "unpaid";
        if (statuses.includes("partial")) return "partial";
        return null; // paid ko intentionally ignore
    })();

  
    return (
        <div className="border-l-4 border-blue-500 rounded-lg overflow-hidden bg-white shadow-sm">

            {/* GROUP HEADER */}
            <div
                className="
          flex items-center gap-4 px-4 py-3
          bg-gradient-to-r from-slate-100 to-slate-50
          border-b border-slate-200
        "
            >
                <Checkbox
                    checked={
                        allSelected
                            ? true
                            : someSelected
                                ? "indeterminate"
                                : false
                    }
                    onCheckedChange={onToggleSelect}
                />

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onToggleExpand}
                    className="hover:bg-white"
                >
                    <ChevronDown
                        className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-0" : "-rotate-90"
                            }`}
                    />
                </Button>

                <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center">
                        <Users className="h-5 w-5 text-blue-600" />
                    </div>

                    <div className="min-w-0">
                        {/* TOP ROW */}
                        <div className="flex flex-wrap gap-2 items-center">
                            <span className="font-semibold text-base text-slate-900 truncate">
                                {group.patientName}
                            </span>

                            {referenceId && (
                                <Badge className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 
                                px-2 py-1 rounded text-xs border border-purple-200 dark:border-purple-700 font-medium">
                                    Ref: {referenceId}
                                </Badge>
                            )}

                            <Badge variant="outline" className="text-xs">
                                ID: {group.patientId}
                            </Badge>

                            <span className="flex items-center gap-1 text-xs text-slate-600">
                                <Calendar className="h-3 w-3" />
                                {dayjs(group.date).format("DD MMM YYYY")}
                            </span>
                        </div>

                        {/* STATUS ROW */}
                        <div className="flex gap-2 mt-1">
                            <Badge variant="secondary" className="text-xs">
                                {group.reports.length} Reports
                            </Badge>

                            {/* ✅ PAYMENT STATUS - Sirf unpaid/partial mein show hoga */}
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
                        <Button size="icon" variant="ghost" onClick={onPrint}>
                            <Printer className="h-4 w-4 text-blue-600" />
                        </Button>
                    </IfHasPermission>

                    <IfHasPermission permission="download_report">
                        <Button size="icon" variant="ghost" onClick={onDownload}>
                            <ArrowDownToLine className="h-4 w-4 text-green-600" />
                        </Button>
                    </IfHasPermission>

                    <IfHasPermission permission="share_report">
                        <Button size="icon" variant="ghost" onClick={onShare}>
                            <Share className="h-4 w-4 text-purple-600" />
                        </Button>
                    </IfHasPermission>
                </div>
            </div>
        </div>
    );
}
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
} from "lucide-react";
import { useLabFormat } from "@/hooks/useLabFormat";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useIsMobile } from "@/hooks/use-mobile";

interface Report {
  _id: string;
  patientTest?: {
    _id: string;
    patient?: { fullName?: string; patientId?: string };
    test?: { testName?: string; testType?: string };
  };
  reportedBy?: { name?: string; email?: string; role?: { name?: string } };
  createdAt: string;
  status: "pending" | "in-progress" | "completed" | "approved";
}

interface ReportItemProps {
  report: Report;
  isSelected: boolean;
  onToggleSelection: (id: string) => void;
  onAction: (action: string, report: Report) => void;
  index: number;
  getStatusColor: (status?: string) => string;
}

export const ReportItem: React.FC<ReportItemProps> = ({
  report,
  isSelected,
  onToggleSelection,
  onAction,
  index,
  getStatusColor,
}) => {
  const { formatDate } = useLabFormat();
  const isMobile = useIsMobile();

  const patientName = report.patientTest?.patient?.fullName ?? "Unnamed";
  const patientId = report.patientTest?.patient?.patientId ?? "ID-Unknown";
  const testName = report.patientTest?.test?.testName ?? "Unknown Test";
  const testType = report.patientTest?.test?.testType ?? "No Type";

  let reportedByName = "Unknown";
  if (report.reportedBy) {
    if (report.reportedBy.role?.name === "doctor" && report.reportedBy.name) {
      reportedByName = `Dr. ${report.reportedBy.name}`;
    } else {
      reportedByName = report.reportedBy.name || report.reportedBy.email || "Unknown";
    }
  }

  const commonButtonClass = "h-9 w-9 rounded-full hover:bg-muted transition-colors";
  const commonDropdownItemClass = "flex items-center gap-2 cursor-pointer";

  const actionButtons = (
    <>
      <Button
        variant="ghost"
        size="icon"
        className={commonButtonClass}
        onClick={() => onAction("view", report)}
        title="View Report"
        disabled={report.status === "pending"}
      >
        <Eye className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={commonButtonClass}
        onClick={() => onAction("download", report)}
        title="Download Report"
        disabled={report.status === "pending"}
      >
        <ArrowDownToLine className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={commonButtonClass}
        onClick={() => onAction("print", report)}
        title="Print Report"
        disabled={report.status === "pending"}
      >
        <Printer className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className={commonButtonClass}
        onClick={() => onAction("share", report)}
        title="Share Report"
        disabled={report.status === "pending"}
      >
        <Share2 className="h-4 w-4" />
      </Button>
    </>
  );

  const actionDropdown = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className={commonButtonClass}>
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          className={commonDropdownItemClass}
          onClick={() => onAction("view", report)}
          disabled={report.status === "pending"}
        >
          <Eye className="h-4 w-4" /> View
        </DropdownMenuItem>
        <DropdownMenuItem
          className={commonDropdownItemClass}
          onClick={() => onAction("download", report)}
          disabled={report.status === "pending"}
        >
          <ArrowDownToLine className="h-4 w-4" /> Download
        </DropdownMenuItem>
        <DropdownMenuItem
          className={commonDropdownItemClass}
          onClick={() => onAction("print", report)}
          disabled={report.status === "pending"}
        >
          <Printer className="h-4 w-4" /> Print
        </DropdownMenuItem>
        <DropdownMenuItem
          className={commonDropdownItemClass}
          onClick={() => onAction("share", report)}
          disabled={report.status === "pending"}
        >
          <Share2 className="h-4 w-4" /> Share
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div
      className={`flex flex-col md:flex-row md:items-center md:justify-between p-4 transition-colors hover:bg-muted/50 ${
        index % 2 === 0 ? "bg-card" : "bg-muted"
      }`}
    >
      {/* Left Side: Checkbox, Icon, Patient Info, Test Info */}
      <div className="flex items-center gap-3 mb-4 md:mb-0">
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => onToggleSelection(report._id)}
          className="data-[state=checked]:bg-lab-blue data-[state=checked]:border-lab-blue shrink-0"
        />
        <div className="bg-gradient-to-br from-lab-blue to-lab-teal p-3 rounded-lg text-white shrink-0">
          <FileText className="h-5 w-5" />
        </div>
        <div className="flex-grow">
          <div className="font-semibold text-foreground">{patientName}</div>
          <div className="text-sm text-muted-foreground flex items-center gap-1 flex-wrap">
            <span className="text-lab-blue">{patientId}</span>
            <span className="hidden sm:inline text-muted-foreground">•</span>
            <Badge
              variant="outline"
              className="text-xs capitalize border-blue-300 text-blue-800"
            >
              {testName}
            </Badge>
            <Badge
              variant="outline"
              className="text-xs capitalize border-teal-300 text-teal-800"
            >
              {testType}
            </Badge>
          </div>
          {report.reportedBy && (
            <span className="text-xs text-muted-foreground block mt-1">
              Reported by: {reportedByName}
            </span>
          )}
        </div>
      </div>

      {/* Right Side: Date, Status, Actions */}
      <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
        <div className="flex items-center text-sm text-muted-foreground whitespace-nowrap order-2 md:order-1">
          <CalendarRange className="mr-1.5 h-4 w-4" />
          {formatDate(report.createdAt)}
        </div>
        <Badge
          variant="outline"
          className={`${getStatusColor(
            report.status
          )} px-3 py-1 uppercase text-xs font-semibold tracking-wider order-1 md:order-2 shrink-0 self-start md:self-center`}
        >
          {report.status}
        </Badge>
        <div className="flex items-center order-3 md:order-3 shrink-0">
          {isMobile ? actionDropdown : actionButtons}
        </div>
      </div>
    </div>
  );
};

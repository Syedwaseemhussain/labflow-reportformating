// src/patient-portal/components/PatientReportItem.tsx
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
} from "lucide-react";
import { useLabFormat } from "@/hooks/useLabFormat";
import { useIsMobile } from "@/hooks/use-mobile";

interface ReportItemProps {
  report: any; // Use your Report interface
  onAction: (action: string, report: any) => void;
}

export const PatientReportItem: React.FC<ReportItemProps> = ({
  report,
  onAction,
}) => {
  const { formatDate } = useLabFormat();
  const isMobile = useIsMobile();

  const commonButtonClass = "h-9 w-9 rounded-full hover:bg-muted transition-colors";

  const actionButtons = (
    <>
      <Button
        variant="ghost"
        size="icon"
        className={commonButtonClass}
        onClick={() =>{onAction("view", report)}}
        title="View Report"
        disabled={report.status !== "completed"}
      >
        <Eye className="h-4 w-4" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        className={commonButtonClass}
        onClick={() => onAction("download", report)}
        title="Download Report"
        disabled={report.status !== "completed"}
      >
        <ArrowDownToLine className="h-4 w-4" />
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

  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between px-4 py-3 transition-colors hover:bg-muted/50 bg-card">
      {/* Patient Info + Test */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
        <div className="bg-gradient-to-br from-lab-blue to-lab-teal p-3 rounded-lg text-white shrink-0">
          <FileText className="h-5 w-5" />
        </div>

        <div className="flex flex-col gap-1 w-full">
          <div className="font-semibold text-foreground">
            {report.patientTest?.test?.testName || "Unnamed"}
          </div>
          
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
          className={`${
            report.status === "completed"
              ? "bg-green-100 text-green-800"
              : "bg-gray-100 text-gray-800"
          } px-3 py-1 uppercase text-xs font-semibold tracking-wider`}
        >
          {report.status}
        </Badge>

        <div className="flex flex-wrap items-center gap-1">
          {actionButtons}
        </div>
      </div>
    </div>
  );
};
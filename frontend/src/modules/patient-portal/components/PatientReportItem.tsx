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
  Lock,
} from "lucide-react";
import { useLabFormat } from "@/hooks/useLabFormat";
import { useIsMobile } from "@/hooks/use-mobile";

interface ReportItemProps {
  report: any;
  onAction: (action: string, report: any) => void;
  isDisabled?: boolean;
}

export const PatientReportItem: React.FC<ReportItemProps> = ({
  report,
  onAction,
  isDisabled = false,
}) => {
  const { formatDate } = useLabFormat();
  const isMobile = useIsMobile();

  const isFinal =
    ["approved", "completed"].includes(report.status);

  // ✅ FIXED: Case insensitive payment check
  const isReportAccessible = !isDisabled && report.paymentStatus?.toLowerCase() === 'paid';



  const handleAction = (action: string) => {
    if (!isReportAccessible) {
      return;
    }
    onAction(action, report);
  };

  const commonButtonClass = `h-9 w-9 rounded-full hover:bg-muted transition-colors ${!isReportAccessible ? "opacity-50 cursor-not-allowed" : ""
    }`;

  const actionButtons = (
    <>
      <Button
        variant="ghost"
        size="icon"
        className={commonButtonClass}
        onClick={() => handleAction("view")}
        title={isReportAccessible ? "View Report" : "Payment Required"}
        disabled={!isFinal || !isReportAccessible}
      >
        <Eye className="h-4 w-4" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        className={commonButtonClass}
        onClick={() => handleAction("download")}
        title={isReportAccessible ? "Download Report" : "Payment Required"}
        disabled={!isFinal || !isReportAccessible}
      >
        <ArrowDownToLine className="h-4 w-4" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        className={commonButtonClass}
        onClick={() => handleAction("share")}
        title={isReportAccessible ? "Share Report" : "Payment Required"}
        disabled={!isFinal || !isReportAccessible}
      >
        <Share2 className="h-4 w-4" />
      </Button>
    </>
  );

  // ✅ FIXED: Payment Status Badge (case insensitive)
  const PaymentStatusBadge = () => {
    const normalizedStatus = report.paymentStatus?.toLowerCase();

    if (normalizedStatus === 'paid') {
      return null;
    }

    const getPaymentConfig = () => {
      switch (normalizedStatus) {
        case 'unpaid':
          return {
            color: 'bg-red-100 text-red-800 border-red-200',
            icon: Lock,
            label: 'Unpaid'
          };
        case 'partial':
          return {
            color: 'bg-amber-100 text-amber-800 border-amber-200',
            icon: Lock,
            label: `Partial (${report.paidAmount || 0}/${report.totalAmount || 0})`
          };
        default:
          return {
            color: 'bg-gray-100 text-gray-800 border-gray-200',
            icon: Lock,
            label: 'Payment Required'
          };
      }
    };

    const config = getPaymentConfig();

    return (
      <Badge className={`text-xs ${config.color} font-medium`}>
        <div className="flex items-center gap-1">
          <config.icon className="h-3 w-3" />
          <span>{config.label}</span>
        </div>
      </Badge>
    );
  };

  return (
    <div className={`flex flex-col md:flex-row md:items-center md:justify-between px-4 py-3 transition-colors hover:bg-muted/50 bg-card ${!isReportAccessible ? "opacity-70" : ""
      }`}>
      {/* Patient Info + Test */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full">
        <div className={`p-3 rounded-lg text-white shrink-0 ${isReportAccessible
          ? "bg-gradient-to-br from-lab-blue to-lab-teal"
          : "bg-gradient-to-br from-gray-400 to-gray-500"
          }`}>
          {isReportAccessible ? (
            <FileText className="h-5 w-5" />
          ) : (
            <Lock className="h-5 w-5" />
          )}
        </div>

        <div className="flex flex-col gap-1 w-full">
          <div className="font-semibold text-foreground flex items-center gap-2">
            {report.testName || report.patientTest?.test?.testName || "Unnamed"}
            <PaymentStatusBadge />
          </div>
          {(report.testCategory || report.patientTest?.test?.testCategory) && (
            <div className="text-xs text-muted-foreground">
              {report.testCategory || report.patientTest?.test?.testCategory}
            </div>
          )}

          {/* ✅ Show payment warning message */}
          {!isReportAccessible && (
            <div className="text-xs text-red-600 font-medium mt-1">
              Complete payment to access this report
            </div>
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
          className={`${report.status === "completed"
            ? "bg-green-100 text-green-800"
            : "bg-gray-100 text-gray-800"
            } px-3 py-1 uppercase text-xs font-semibold tracking-wider ${!isReportAccessible ? "opacity-60" : ""
            }`}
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

import { AlertCircle, Badge, CheckCircle, Clock, FileText } from "lucide-react";

// Get status icon
export const getStatusIcon = (status?: string) => {
    switch (status?.toLowerCase()) {
        case "pending": return <Clock className="h-4 w-4" />;
        case "in-progress": return <AlertCircle className="h-4 w-4" />;
        case "completed": return <CheckCircle className="h-4 w-4" />;
        case "approved": return <CheckCircle className="h-4 w-4" />;
        default: return <FileText className="h-4 w-4" />;
    }
};

export const getStatusColor = (status?: string): string => {
    if (!status) return "bg-gray-100 text-gray-800 border-gray-200";

    const map: Record<string, string> = {
        pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
        "in-progress": "bg-blue-100 text-blue-800 border-blue-200",
        completed: "bg-green-100 text-green-800 border-green-200",
        approved: "bg-purple-100 text-purple-800 border-purple-200",
    };

    return map[status.toLowerCase()] || "bg-gray-100 text-gray-800 border-gray-200";
};

// ✅ Payment Status Badge Component
export type PaymentStatus = "paid" | "unpaid" | "partial";

export const getPaymentStatusConfig = (
    status?: string,
    paidAmount?: number,
    totalAmount?: number
) => {
    if (!status || status === "paid") return null;

    const normalized = status.toLowerCase().trim();

    switch (normalized) {
        case "unpaid":
            return {
                color: "bg-red-100 text-red-800 border-red-200",
                icon: AlertCircle,
                label: "Unpaid",
            };

        case "partial":
        case "partially paid":
            return {
                color: "bg-amber-100 text-amber-800 border-amber-200",
                icon: AlertCircle,
                label:
                    paidAmount && totalAmount
                        ? `Partial (${paidAmount}/${totalAmount})`
                        : "Partial Paid",
            };

        default:
            return {
                color: "bg-gray-100 text-gray-800 border-gray-200",
                icon: AlertCircle,
                label: normalized,
            };
    }
};
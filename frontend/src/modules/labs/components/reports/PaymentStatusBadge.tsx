import { Badge } from "@/components/ui/badge";
import { getPaymentStatusConfig } from "@/modules/labs/utils/reportStatus";

interface Props {
    paymentStatus?: string;
    paidAmount?: number;
    totalAmount?: number;
}

export const PaymentStatusBadge = ({
    paymentStatus,
    paidAmount,
    totalAmount,
}: Props) => {
    const config = getPaymentStatusConfig(
        paymentStatus,
        paidAmount,
        totalAmount
    );

    if (!config) return null;

    const Icon = config.icon;

    return (
        <Badge className={`text-xs font-medium border ${config.color}`}>
            <div className="flex items-center gap-1">
                <Icon className="h-3 w-3" />
                <span>{config.label}</span>
            </div>
        </Badge>
    );
};

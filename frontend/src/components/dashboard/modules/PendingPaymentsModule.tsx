import { StatCard } from "@/components/dashboard/StatCard";
import { Wallet } from "lucide-react";

const humanChange = (diff: number, period: string) =>
  diff === 0
    ? `No change vs previous ${period}`
    : diff > 0
      ? `${diff} more than previous ${period}`
      : `${Math.abs(diff)} less than previous ${period}`;

export const PendingPaymentsModule = ({ data, formatCurrency, selectedPeriod }) => {
  const stat = data.pendingPayments; // StatWithTrend
  return (
    <StatCard
      title="Pending Payments"
      value={formatCurrency(stat.value)}
      description={humanChange(stat.difference, selectedPeriod)}
      trend={{ value: Number(stat.trend.toFixed?.(1) ?? stat.trend), isPositive: stat.trend >= 0 }}
      icon={Wallet}
      iconColor="text-amber-600"
    />
  );
};

import { StatCard } from "@/components/dashboard/StatCard";
import { HandCoins } from "lucide-react";

const humanChange = (diff: number, period: string) =>
  diff === 0
    ? `No change vs previous ${period}`
    : diff > 0
      ? `${diff} more than previous ${period}`
      : `${Math.abs(diff)} less than previous ${period}`;

export const ReferralCommissionModule = ({ data, formatCurrency, selectedPeriod }) => {
  const stat = data.referralCommission; // StatWithTrend
  return (
    <StatCard
      title="Referral Commission"
      value={formatCurrency(stat.value)}
      description={humanChange(stat.difference, selectedPeriod)}
      trend={{ value: Number(stat.trend.toFixed?.(1) ?? stat.trend), isPositive: stat.trend >= 0 }}
      icon={HandCoins}
      iconColor="text-emerald-600"
    />
  );
};

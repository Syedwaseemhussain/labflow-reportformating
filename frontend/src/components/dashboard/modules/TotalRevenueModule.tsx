// modules/TotalRevenueModule.tsx
import { StatCard } from "@/components/dashboard/StatCard";
import { Banknote } from "lucide-react";

const changeLine = (
  diff: number,
  period: string,
  formatCurrency: (n: number) => string
) =>
  diff === 0
    ? `No change vs previous ${period}`
    : `${diff > 0 ? "+" : "-"}${formatCurrency(Math.abs(diff))} vs previous ${period}`;

export const TotalRevenueModule = ({ data, formatCurrency, selectedPeriod }) => {
  // ✅ StatWithTrend shape: { value, difference, trend }
  const stat = data?.revenue ?? { value: 0, difference: 0, trend: 0 };

  const trendValue =
    typeof stat.trend === "number" && Number.isFinite(stat.trend)
      ? Number(stat.trend.toFixed(1))
      : 0;

  return (
    <StatCard
      title="Actual Cash"
      value={formatCurrency(stat.value)}
      description={changeLine(stat.difference, selectedPeriod, formatCurrency)}
      trend={{ value: trendValue, isPositive: trendValue >= 0 }}
      icon={Banknote}
      iconColor="text-green-500"
    />
    
  );
};

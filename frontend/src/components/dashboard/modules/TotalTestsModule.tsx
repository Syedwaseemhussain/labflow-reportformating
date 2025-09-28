// modules/TotalTestsModule.tsx
import { StatCard } from "@/components/dashboard/StatCard";
import { Activity } from "lucide-react";

const changeLine = (diff: number, period: string) =>
  diff === 0
    ? `No change vs previous ${period}`
    : diff > 0
      ? `${diff} more than previous ${period}`
      : `${Math.abs(diff)} fewer than previous ${period}`;

export const TotalTestsModule = ({ data, selectedPeriod }) => {
  const stat = data?.totalTests ?? { value: 0, difference: 0, trend: 0 };

  return (
    <StatCard
      title="Total Tests"
      value={stat.value}
      // ✅ always show comparison line (realtime vs previous period)
      description={changeLine(stat.difference, selectedPeriod)}
      // ✅ use actual trend sign and round to 1 decimal
      trend={{ value: Number(stat.trend?.toFixed?.(1) ?? stat.trend), isPositive: stat.trend >= 0 }}
      icon={Activity}
    />
  );
};

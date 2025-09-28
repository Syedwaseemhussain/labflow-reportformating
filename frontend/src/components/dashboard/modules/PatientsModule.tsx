// modules/PatientsModule.tsx
import { StatCard } from "@/components/dashboard/StatCard";
import { Users } from "lucide-react";

const changeLine = (diff: number, period: string) =>
  diff === 0
    ? `No change vs previous ${period}`
    : diff > 0
    ? `${diff} more than previous ${period}`
    : `${Math.abs(diff)} fewer than previous ${period}`;

export const PatientsModule = ({ data, selectedPeriod }) => {
  // Backend shape: { value, difference, trend }
  const stat = data?.activePatients ?? { value: 0, difference: 0, trend: 0 };

  const trendValue =
    typeof stat.trend === "number" && Number.isFinite(stat.trend)
      ? Number(stat.trend.toFixed(1))
      : 0;

  return (
    <StatCard
      title="Active Patients"
      value={stat.value}
      description={changeLine(stat.difference, selectedPeriod)}
      trend={{ value: trendValue, isPositive: trendValue >= 0 }}
      icon={Users}
      iconColor="text-lab-green"
    />
  );
};

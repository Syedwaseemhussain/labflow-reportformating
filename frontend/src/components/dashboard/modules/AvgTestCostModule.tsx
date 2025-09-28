// src/components/dashboard/modules/AvgTestCostModule.tsx
import { StatCard } from "@/components/dashboard/StatCard";
import { TrendingUp } from "lucide-react";

export const AvgTestCostModule = ({ data, formatCurrency, selectedPeriod }) => (
  <StatCard
    title="Average Test Cost"
    value={formatCurrency(data.avgTestCost.value)}
    description={`↑ ${data.avgTestCost.trend}% from last ${selectedPeriod}`}
    trend={{ value: data.avgTestCost.trend, isPositive: true }}
    icon={TrendingUp}
    iconColor="text-lab-teal"
  />
);

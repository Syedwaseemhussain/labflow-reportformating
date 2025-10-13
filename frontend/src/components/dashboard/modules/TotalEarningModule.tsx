// modules/TotalEarningModule.tsx
// modules/TotalEarningModule.tsx
import { StatCard } from "@/components/dashboard/StatCard";
import { TrendingUp } from "lucide-react";

const changeLine = (
    diff: number,
    period: string,
    formatCurrency: (n: number) => string
) =>
    diff === 0
        ? `No change vs previous ${period}`
        : `${diff > 0 ? "+" : "-"}${formatCurrency(Math.abs(diff))} vs previous ${period}`;

export const TotalEarningModule = ({ data, formatCurrency, selectedPeriod }) => {
    // ✅ CORRECT CALCULATION: Total Earning = Actual Cash + Outstanding
    const actualCash = data?.revenue?.value ?? 0;
    const outstanding = data?.pendingPayments?.value ?? 0; // ✅ Outstanding amount
    const totalEarning = actualCash + outstanding;

    // ✅ Previous period calculations
    const prevActualCash = (data?.revenue?.value ?? 0) - (data?.revenue?.difference ?? 0);
    const prevOutstanding = (data?.pendingPayments?.value ?? 0) - (data?.pendingPayments?.difference ?? 0);
    const prevTotalEarning = prevActualCash + prevOutstanding;
    
    // ✅ Difference and trend
    const difference = totalEarning - prevTotalEarning;
    const trend = prevTotalEarning > 0 ? ((difference / prevTotalEarning) * 100) : (totalEarning > 0 ? 100 : 0);

    const trendValue =
        typeof trend === "number" && Number.isFinite(trend)
            ? Number(trend.toFixed(1))
            : 0;

    return (
        <StatCard
            title="Total Earning"
            value={formatCurrency(totalEarning)}
            description={changeLine(difference, selectedPeriod, formatCurrency)}
            trend={{ value: trendValue, isPositive: trendValue >= 0 }}
            icon={TrendingUp}
            iconColor="text-blue-500"
        />
    );
};
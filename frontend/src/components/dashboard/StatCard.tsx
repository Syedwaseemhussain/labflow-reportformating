import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  description?: string;
  trend?: {
    value: number;      // can be negative or positive
    isPositive: boolean;
  };
  className?: string;
  iconColor?: string;
}

export function StatCard({
  title,
  value,
  icon: Icon,
  description,
  trend,
  className,
  iconColor = "text-lab-blue",
}: StatCardProps) {
  // Normalize trend for display
  const hasTrend =
    trend !== undefined &&
    typeof trend.value === "number" &&
    Number.isFinite(trend.value);

  const absTrend = hasTrend ? Math.abs(trend!.value) : 0;
  const sign =
    !hasTrend || absTrend === 0 ? "" : trend!.isPositive ? "+" : "−"; // nice minus

  return (
    <div className={cn("stat-card flex flex-col", className)}>
      <div className="flex justify-between items-center mb-2">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <div className={cn("p-2 rounded-lg bg-lab-lightBlue", iconColor)}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="flex items-baseline gap-2">
        <h3 className="text-2xl font-bold">{value}</h3>

        {hasTrend && (
          <span
            className={cn(
              "text-xs font-medium",
              trend!.isPositive ? "text-green-600" : "text-red-500"
            )}
          >
            {sign}
            {absTrend}%
          </span>
        )}
      </div>

      {description && (
        <p className="mt-1 text-xs text-muted-foreground">{description}</p>
      )}
    </div>
  );
}

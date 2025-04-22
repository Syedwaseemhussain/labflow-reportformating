import React from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  defs,
  linearGradient,
  stop,
} from "recharts";

interface ChartDataPoint {
  date: string;
  income: number;
  expense: number;
}

interface Props {
  data: ChartDataPoint[];
}

export const FinancialOverviewChart: React.FC<Props> = ({ data }) => {
  return (
    <div className="w-full bg-white shadow-md rounded-xl border px-6 py-4">
      <div className="mb-4">
        <h2 className="text-xl font-semibold text-gray-800">📈 Financial Overview</h2>
        <p className="text-sm text-muted-foreground">Income vs Expenses per day</p>
      </div>

      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data}>
          {/* Grid */}
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />

          {/* Axes */}
          <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
          <YAxis stroke="#9ca3af" fontSize={12} />

          {/* Tooltip */}
          <Tooltip
            contentStyle={{
              backgroundColor: "#fff",
              borderRadius: "8px",
              border: "1px solid #e5e7eb",
              boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
              fontSize: "14px",
            }}
            formatter={(value: number) => `$${value.toFixed(2)}`}
          />

          {/* Legend */}
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            height={36}
            formatter={(value) => (
              <span style={{ color: "#4b5563", fontSize: "14px" }}>{value}</span>
            )}
          />

          {/* Income Line with gradient */}
          <defs>
            <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" stopOpacity={0.9} />
              <stop offset="100%" stopColor="#22c55e" stopOpacity={0.2} />
            </linearGradient>
            <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity={0.9} />
              <stop offset="100%" stopColor="#ef4444" stopOpacity={0.2} />
            </linearGradient>
          </defs>

          <Line
            type="monotone"
            dataKey="income"
            stroke="url(#incomeGradient)"
            strokeWidth={3}
            dot={{ r: 5, stroke: "#22c55e", strokeWidth: 2, fill: "#fff" }}
            activeDot={{ r: 6 }}
          />

          <Line
            type="monotone"
            dataKey="expense"
            stroke="url(#expenseGradient)"
            strokeWidth={3}
            dot={{ r: 5, stroke: "#ef4444", strokeWidth: 2, fill: "#fff" }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { useLabFormat } from "@/hooks/useLabFormat";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext"; // Assuming you're using AuthContext

interface ChartDataPoint {
  date: string;
  income: number;
  expense: number;
  commission: number;
  paidCommission: number;
}

interface Props {}

export const FinancialOverviewChart: React.FC<Props> = () => {

  const { formatCurrency } = useLabFormat();
  const { user, token } = useAuth(); // Get labId from user context

  const [data, setData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await apiClient.get('/finance/overview', {
          params: { labId: user.labId },
          headers: { Authorization: `Bearer ${token}` }, // ✅ token now defined
        });
        setData(res.data);
      } catch (err) {
        console.error('Error fetching chart data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user.labId, token]);


  if (loading) {
    return <div className="p-4">Loading financial data...</div>;
  }

  return (
    <div className="w-full bg-card text-card-foreground shadow-md rounded-xl border px-6 py-4">
      <div className="mb-4">
        <h2 className="text-xl font-semibold text-gray-800">📈 Financial Overview</h2>
        <p className="text-sm text-muted-foreground">
          Income vs Expenses vs Doctor Commission vs Paid Commission
        </p>
      </div>

      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
          <YAxis
            stroke="#9ca3af"
            fontSize={12}
            tickFormatter={(val: number) => formatCurrency(val)}
          />
          <Tooltip
             contentStyle={{
                backgroundColor: "hsl(var(--card))",
                color: "hsl(var(--card-foreground))",
                borderRadius: "8px",
                border: "1px solid hsl(var(--border))",
                boxShadow: "0 2px 10px rgba(0, 0, 0, 0.1)",
                fontSize: "14px",
              }}
            formatter={(value: number, name: string) => [formatCurrency(value), name]}
          />
          <Legend verticalAlign="bottom" iconType="circle" height={36} />
          <defs>
            <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" stopOpacity={0.9} />
              <stop offset="100%" stopColor="#22c55e" stopOpacity={0.2} />
            </linearGradient>
            <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity={0.9} />
              <stop offset="100%" stopColor="#ef4444" stopOpacity={0.2} />
            </linearGradient>
            <linearGradient id="commissionGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.9} />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.2} />
            </linearGradient>
            <linearGradient id="paidCommissionGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.9} />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.2} />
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
          <Line
            type="monotone"
            dataKey="commission"
            stroke="url(#commissionGradient)"
            strokeWidth={3}
            dot={{ r: 5, stroke: "#3b82f6", strokeWidth: 2, fill: "#fff" }}
            activeDot={{ r: 6 }}
          />
          <Line
            type="monotone"
            dataKey="paidCommission"
            stroke="url(#paidCommissionGradient)"
            strokeWidth={3}
            dot={{ r: 5, stroke: "#8b5cf6", strokeWidth: 2, fill: "#fff" }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

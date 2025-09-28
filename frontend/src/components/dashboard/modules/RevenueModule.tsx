import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useToast } from "@/components/ui/use-toast";
import { useLabFormat } from "@/hooks/useLabFormat";

interface RevenueProps {
  startDate: string;
  endDate: string;
}

interface ChartPoint {
  name: string;
  revenue: number;
  expenses: number;
}

export const RevenueModule = ({ startDate, endDate }: RevenueProps) => {
  const { toast } = useToast();
  const { formatCurrency } = useLabFormat();

  const { data, isLoading, error } = useQuery<ChartPoint[]>({
    queryKey: ['revenueChart', startDate, endDate],
    queryFn: async () => {
      const res = await apiClient.get('/dashboard/owner/chart', {
        params: { startDate, endDate },
      });
      return res.data;
    }
  });

  return (
    <Card className="h-full md:col-span-4">
      <CardHeader>
        <CardTitle>Revenue Overview</CardTitle>
        <CardDescription>Monthly revenue & expenses breakdown</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading && <p>Loading chart...</p>}
        {error && (
          <p className="text-red-500">Failed to load chart data</p>
        )}
        {Array.isArray(data) && data.length > 0 ? (
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis
                  tickFormatter={(value) => formatCurrency(value)}
                  domain={[0, 'auto']}
                  fontSize={12}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(value as number), undefined]}
                  labelStyle={{ fontWeight: 'bold' }}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.08)'
                  }}
                />
                <Legend />
                <Bar dataKey="revenue" fill="#4098D7" name="Revenue" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" fill="#F3A712" name="Expenses" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : !isLoading && !error && (
          <div className="text-center p-8">No revenue/expense data for this period.</div>
        )}
      </CardContent>
    </Card>
  );
};

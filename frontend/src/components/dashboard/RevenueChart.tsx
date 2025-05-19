import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api'; // ✅ Your axios instance
import { useToast } from "@/components/ui/use-toast";
import { useLabFormat } from "@/hooks/useLabFormat";

interface RevenueChartProps {
    startDate: string;
    endDate: string;
}

interface ChartPoint {
  name: string;
  revenue: number;
  expenses: number;
}

export function RevenueChart({ startDate, endDate }: RevenueChartProps) {
    const { toast } = useToast();
   const { formatCurrency } = useLabFormat();

  const { data, isLoading, error } = useQuery<ChartPoint[]>({
      queryKey: ['revenueChart', startDate, endDate],
      queryFn: async () => {
        const res = await apiClient.get('/dashboard/owner/chart', {
          params: { startDate, endDate },
        });
        return res.data; // ✅ assumes API returns an array of { name, revenue, expenses }
    }
  });

  if (isLoading) {
    return <p>Loading chart...</p>;
  }

  if (error || !Array.isArray(data)) {
    toast({ title: 'Error', description: 'Failed to load chart data', variant: 'destructive' });
    return <p>Unable to load chart data</p>;
  }

 return (
     <div className="h-[300px] w-full">
       <ResponsiveContainer width="100%" height="100%">
         <BarChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
           <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
           <XAxis dataKey="name" tick={{ fontSize: 12 }} />
           <YAxis
             tickFormatter={(value) => formatCurrency(value)} // ✅ Currency formatting
             fontSize={12}
           />
           <Tooltip
             formatter={(value) => [formatCurrency(value as number), undefined]} // ✅ Tooltip currency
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
   );
 }

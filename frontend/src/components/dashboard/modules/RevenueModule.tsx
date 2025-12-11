import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useLabFormat } from "@/hooks/useLabFormat";
import { useMemo, useState } from 'react';
import { format, parseISO, eachDayOfInterval } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface RevenueProps {
  startDate: string;
  endDate: string;
}

interface ChartPoint {
  name: string;
  revenue: number;
  expenses: number;
  // Profit REMOVED for privacy
}

export const RevenueModule = ({ startDate, endDate }: RevenueProps) => {
  const { formatCurrency } = useLabFormat();
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');

  const { data = [], isLoading, isError } = useQuery({
    queryKey: ['revenueChart', startDate, endDate],
    queryFn: async () => {
      const res = await apiClient.get('/dashboard/owner/chart', {
        params: { startDate, endDate },
      });

      // Transform data WITHOUT profit calculation
      return res.data.map((item: any) => ({
        name: item.date,
        revenue: Number(item.revenue) || 0,
        expenses: Number(item.expenses) || 0
        // Profit calculation removed
      }));
    },
  });

  // Fill missing days
  const completeData = useMemo(() => {
    try {
      const start = parseISO(startDate);
      const end = parseISO(endDate);
      const allDays = eachDayOfInterval({ start, end });
      
      const dataMap = new Map();
      data.forEach(item => dataMap.set(item.name, item));

      return allDays.map(date => {
        const dateStr = format(date, 'yyyy-MM-dd');
        const existing = dataMap.get(dateStr);
        
        return existing || {
          name: dateStr,
          revenue: 0,
          expenses: 0
        };
      });
    } catch (error) {
      return data;
    }
  }, [data, startDate, endDate]);

  // Calculate totals WITHOUT profit
  const totals = useMemo(() => {
    return {
      revenue: completeData.reduce((sum, item) => sum + item.revenue, 0),
      expenses: completeData.reduce((sum, item) => sum + item.expenses, 0),
      days: completeData.length,
      activeDays: completeData.filter(item => item.revenue > 0 || item.expenses > 0).length
    };
  }, [completeData]);

  // Calculate Y-axis domain based on max of revenue and expenses
  const yAxisDomain = useMemo(() => {
    if (completeData.length === 0) return [0, 1000];
    
    const allValues = completeData.flatMap(item => [
      item.revenue,
      item.expenses
    ]);
    const maxValue = Math.max(...allValues);
    const roundedMax = Math.ceil(maxValue / 1000) * 1000;
    return [0, roundedMax || 1000];
  }, [completeData]);

  if (isLoading) {
    return (
      <Card className="h-full md:col-span-4">
        <CardHeader>
          <CardTitle>Revenue & Expenses</CardTitle>
          <CardDescription>Loading data...</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[400px]">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-900"></div>
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <Card className="h-full md:col-span-4">
        <CardHeader>
          <CardTitle>Revenue & Expenses</CardTitle>
          <CardDescription>Unable to load data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center p-8 text-red-500">
            Failed to load financial data. Please try again.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full md:col-span-4">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Financial Overview</CardTitle>
            <CardDescription className="flex items-center gap-4">
              <span>
                {format(parseISO(startDate), 'MMM dd')} - {format(parseISO(endDate), 'MMM dd')}
              </span>
              <span className="text-xs bg-gray-100 px-2 py-1 rounded">
                {totals.activeDays} active days
              </span>
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('chart')}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                viewMode === 'chart' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📊 Chart
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                viewMode === 'table' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              📋 Table
            </button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {/* Summary Stats - Revenue & Expenses only */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <p className="text-sm font-medium text-blue-700">Total Revenue</p>
            </div>
            <p className="text-2xl font-bold text-blue-800">
              {formatCurrency(totals.revenue)}
            </p>
            <p className="text-xs text-blue-600 mt-1">
              {completeData.filter(d => d.revenue > 0).length} days with revenue
            </p>
          </div>
          
          <div className="bg-amber-50 p-4 rounded-lg border border-amber-100">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 rounded-full bg-amber-500"></div>
              <p className="text-sm font-medium text-amber-700">Total Expenses</p>
            </div>
            <p className="text-2xl font-bold text-amber-800">
              {formatCurrency(totals.expenses)}
            </p>
            <p className="text-xs text-amber-600 mt-1">
              {completeData.filter(d => d.expenses > 0).length} days with expenses
            </p>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 rounded-full bg-gray-500"></div>
              <p className="text-sm font-medium text-gray-700">Average Daily</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-gray-800">
                Revenue: {formatCurrency(totals.days > 0 ? totals.revenue / totals.days : 0)}
              </p>
              <p className="text-sm font-medium text-gray-800">
                Expenses: {formatCurrency(totals.days > 0 ? totals.expenses / totals.days : 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Chart View */}
        {viewMode === 'chart' && (
          <div className="h-[350px] mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={completeData} 
                margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11 }}
                  tickFormatter={(value) => format(parseISO(value), 'MMM dd')}
                />
                <YAxis
                  tickFormatter={formatCurrency}
                  fontSize={12}
                  domain={yAxisDomain}
                />
                <Tooltip
                  formatter={(value, name) => {
                    const label = name === 'revenue' ? 'Revenue' : 'Expenses';
                    return [formatCurrency(Number(value)), label];
                  }}
                  labelFormatter={(label) => format(parseISO(label), 'PPP')}
                  contentStyle={{
                    backgroundColor: 'white',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                />
                <Legend />
                <Bar 
                  dataKey="revenue" 
                  fill="#3b82f6" 
                  name="Revenue" 
                  radius={[2, 2, 0, 0]}
                />
                <Bar 
                  dataKey="expenses" 
                  fill="#f59e0b" 
                  name="Expenses" 
                  radius={[2, 2, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Table View */}
        {viewMode === 'table' && (
          <div className="h-[350px] overflow-y-auto border rounded-lg">
            <Table>
              <TableHeader className="sticky top-0 bg-white">
                <TableRow>
                  <TableHead className="font-medium">Date</TableHead>
                  <TableHead className="text-right font-medium">
                    <span className="text-blue-600">Revenue</span>
                  </TableHead>
                  <TableHead className="text-right font-medium">
                    <span className="text-amber-600">Expenses</span>
                  </TableHead>
                  <TableHead className="text-right font-medium text-gray-600">
                    Activity
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {completeData.map((item) => (
                  <TableRow key={item.name} className="hover:bg-gray-50">
                    <TableCell className="font-medium">
                      {format(parseISO(item.name), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      <span className="text-blue-700">
                        {formatCurrency(item.revenue)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="text-amber-700">
                        {formatCurrency(item.expenses)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {item.revenue > 0 || item.expenses > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs bg-gray-100 px-2 py-1 rounded">
                          {item.revenue > 0 && (
                            <span className="text-blue-600">💰</span>
                          )}
                          {item.expenses > 0 && (
                            <span className="text-amber-600">💳</span>
                          )}
                          {item.revenue > 0 && item.expenses > 0 ? 'Both' : 
                           item.revenue > 0 ? 'Revenue' : 'Expenses'}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">No activity</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Insights Footer */}
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="flex justify-between items-center text-sm text-gray-600">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                <span>Revenue - Money coming in</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                <span>Expenses - Money going out</span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs">
                Data updated daily • {completeData.length} days shown
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
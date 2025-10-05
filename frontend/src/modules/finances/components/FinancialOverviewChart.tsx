import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useLabFormat } from "@/hooks/useLabFormat";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  TrendingUp, 
  BarChart3, 
  PieChart as PieChartIcon,
  Activity,
  Download,
  Filter
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface ChartDataPoint {
  date: string;
  income: number;
  expense: number;
  commission: number;
  paidCommission: number;
  netAmount?: number;
}

interface Props {
  data?: ChartDataPoint[];
  startDate?: string;
  endDate?: string;
  activeTab?: string;
  height?: number;
}

export const FinancialOverviewChart: React.FC<Props> = ({ 
  startDate, 
  endDate, 
  activeTab = "overview",
  height = 400 
}) => {
  const { formatCurrency } = useLabFormat();
  const { user, token } = useAuth();
  const [data, setData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [chartType, setChartType] = useState<"line" | "bar" | "area">("line");
  const [timeRange, setTimeRange] = useState<"7d" | "30d" | "90d" | "1y">("30d");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await apiClient.get("/finance/overview", {
          params: {
            labId: user?.labId,
            startDate,
            endDate,
            range: timeRange,
          },
          headers: { Authorization: `Bearer ${token}` },
        });
        
        // Add net amount calculation
        const processedData = res.data.map((item: ChartDataPoint) => ({
          ...item,
          netAmount: item.income - item.expense
        }));
        
        setData(processedData);
      } catch (err) {
        console.error("Error fetching chart data:", err);
      } finally {
        setLoading(false);
      }
    };

    if (user?.labId && token) fetchData();
  }, [user?.labId, token, startDate, endDate, timeRange]);

  // Filter data based on active tab
  const getFilteredData = () => {
    switch (activeTab) {
      case "income":
        return data.map(item => ({ 
          date: item.date, 
          income: item.income,
          netAmount: item.netAmount
        }));
      case "expense":
        return data.map(item => ({ 
          date: item.date, 
          expense: item.expense,
          commission: item.commission,
          paidCommission: item.paidCommission
        }));
      case "unpaid":
        return data.map(item => ({ 
          date: item.date, 
          income: item.income,
          netAmount: item.netAmount
        }));
      case "commission":
        return data.map(item => ({ 
          date: item.date, 
          commission: item.commission,
          paidCommission: item.paidCommission
        }));
      default:
        return data;
    }
  };

  const getChartConfig = () => {
    const filteredData = getFilteredData();
    const firstItem = filteredData[0] || {};
    
    switch (activeTab) {
      case "income":
        return {
          dataKeys: ["income", "netAmount"],
          colors: ["#22c55e", "#3b82f6"],
          names: ["Total Income", "Net Amount"],
          gradientIds: ["incomeGradient", "netGradient"]
        };
      case "expense":
        return {
          dataKeys: ["expense", "commission", "paidCommission"],
          colors: ["#ef4444", "#f59e0b", "#8b5cf6"],
          names: ["Expenses", "Doctor Commission", "Paid Commission"],
          gradientIds: ["expenseGradient", "commissionGradient", "paidCommissionGradient"]
        };
      case "commission":
        return {
          dataKeys: ["commission", "paidCommission"],
          colors: ["#f59e0b", "#8b5cf6"],
          names: ["Total Commission", "Paid Commission"],
          gradientIds: ["commissionGradient", "paidCommissionGradient"]
        };
      default:
        return {
          dataKeys: ["income", "expense", "netAmount"],
          colors: ["#22c55e", "#ef4444", "#3b82f6"],
          names: ["Income", "Expenses", "Net Amount"],
          gradientIds: ["incomeGradient", "expenseGradient", "netGradient"]
        };
    }
  };

  const renderChart = () => {
    const filteredData = getFilteredData();
    const config = getChartConfig();

    if (chartType === "bar") {
      return (
        <BarChart data={filteredData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
          <YAxis stroke="#6b7280" fontSize={12} tickFormatter={formatCurrency} />
          <Tooltip formatter={(value: number) => formatCurrency(value)} />
          <Legend />
          {config.dataKeys.map((key, index) => (
            <Bar
              key={key}
              dataKey={key}
              fill={config.colors[index]}
              radius={[4, 4, 0, 0]}
              name={config.names[index]}
            />
          ))}
        </BarChart>
      );
    }

    if (chartType === "area") {
      return (
        <AreaChart data={filteredData}>
          <defs>
            {config.dataKeys.map((key, index) => (
              <linearGradient key={key} id={`area-${key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={config.colors[index]} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={config.colors[index]} stopOpacity={0.1}/>
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
          <YAxis stroke="#6b7280" fontSize={12} tickFormatter={formatCurrency} />
          <Tooltip formatter={(value: number) => formatCurrency(value)} />
          <Legend />
          {config.dataKeys.map((key, index) => (
            <Area
              key={key}
              type="monotone"
              dataKey={key}
              stroke={config.colors[index]}
              fill={`url(#area-${key})`}
              strokeWidth={2}
              name={config.names[index]}
            />
          ))}
        </AreaChart>
      );
    }

    // Default line chart
    return (
      <LineChart data={filteredData}>
        <defs>
          {config.dataKeys.map((key, index) => (
            <linearGradient key={key} id={config.gradientIds[index]} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={config.colors[index]} stopOpacity={0.9} />
              <stop offset="100%" stopColor={config.colors[index]} stopOpacity={0.2} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
        <YAxis stroke="#6b7280" fontSize={12} tickFormatter={formatCurrency} />
        <Tooltip formatter={(value: number) => formatCurrency(value)} />
        <Legend />
        {config.dataKeys.map((key, index) => (
          <Line
            key={key}
            type="monotone"
            dataKey={key}
            stroke={`url(#${config.gradientIds[index]})`}
            strokeWidth={3}
            dot={{ r: 4, stroke: config.colors[index], strokeWidth: 2, fill: "#fff" }}
            activeDot={{ r: 6, stroke: config.colors[index], strokeWidth: 2 }}
            name={config.names[index]}
          />
        ))}
      </LineChart>
    );
  };

  const getChartTitle = () => {
    switch (activeTab) {
      case "income":
        return "📈 Revenue Trends";
      case "expense":
        return "💰 Expense Analysis";
      case "unpaid":
        return "⏳ Outstanding Payments";
      case "commission":
        return "👨‍⚕️ Doctor Commissions";
      default:
        return "📊 Financial Overview";
    }
  };

  const getChartDescription = () => {
    switch (activeTab) {
      case "income":
        return "Total revenue and net amount trends over time";
      case "expense":
        return "Breakdown of expenses and commission payments";
      case "unpaid":
        return "Pending payments and collection performance";
      case "commission":
        return "Doctor commission tracking and payments";
      default:
        return "Complete financial performance overview";
    }
  };

  if (loading) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-muted-foreground mt-2">Loading financial data...</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data.length) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="text-center py-12">
            <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Data Available</h3>
            <p className="text-muted-foreground">Financial data will appear here once available.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full shadow-sm border-l-4 border-l-blue-500">
      <CardContent className="p-6">
        {/* Header with Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{getChartTitle()}</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {getChartDescription()}
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            {/* Time Range Selector */}
            <Tabs value={timeRange} onValueChange={(v: any) => setTimeRange(v)} className="w-auto">
              {/* <TabsList className="grid grid-cols-4 w-fit">
                <TabsTrigger value="7d" className="text-xs">7D</TabsTrigger>
                <TabsTrigger value="30d" className="text-xs">30D</TabsTrigger>
                <TabsTrigger value="90d" className="text-xs">90D</TabsTrigger>
                <TabsTrigger value="1y" className="text-xs">1Y</TabsTrigger>
              </TabsList> */}
            </Tabs>

            {/* Chart Type Selector */}
            <Tabs value={chartType} onValueChange={(v: any) => setChartType(v)} className="w-auto">
              <TabsList className="grid grid-cols-3 w-fit">
                <TabsTrigger value="line" className="p-2">
                  <TrendingUp className="h-4 w-4" />
                </TabsTrigger>
                <TabsTrigger value="bar" className="p-2">
                  <BarChart3 className="h-4 w-4" />
                </TabsTrigger>
                <TabsTrigger value="area" className="p-2">
                  <Activity className="h-4 w-4" />
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Action Buttons */}
            {/* <Button variant="outline" size="sm" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Export
            </Button> */}
          </div>
        </div>

        {/* Main Chart */}
        <ResponsiveContainer width="100%" height={height}>
          {renderChart()}
        </ResponsiveContainer>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
          {getChartConfig().dataKeys.map((key, index) => {
            const total = getFilteredData().reduce((sum, item) => sum + (item[key as keyof ChartDataPoint] as number || 0), 0);
            return (
              <div key={key} className="text-center">
                <p className="text-sm text-muted-foreground mb-1">{getChartConfig().names[index]}</p>
                <p className="text-lg font-semibold" style={{ color: getChartConfig().colors[index] }}>
                  {formatCurrency(total)}
                </p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
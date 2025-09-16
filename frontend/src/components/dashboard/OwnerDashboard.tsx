import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

import { Activity, FileText, Banknote, Users, DollarSign, TrendingUp, Package, AlertTriangle, Clock, TrendingDown, ArrowRight } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatCard } from "@/components/dashboard/StatCard";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { useOwnerDashboard } from "@/hooks/useOwnerDashboard";
import { useLabFormat } from "@/hooks/useLabFormat";
import dayjs from "dayjs";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import { useFilteredData } from "@/hooks/useFilteredData";
import { useAuth } from "@/contexts/AuthContext";
import { getUtcRangeForPeriod } from "@/lib/dateRanges";
import { useLabBranding } from "@/hooks/useLabBranding";
import { useInventoryStats } from "@/hooks/useInventoryStats";


export function OwnerDashboard() {
  const { formatCurrency } = useLabFormat();
  const { user } = useAuth();
  // Centralized Date Filter State
  const [rangeOption, setRangeOption] = useState("7days");
  const [startDate, setStartDate] = useState(dayjs().subtract(6, "day").format("YYYY-MM-DD"));
  const [endDate, setEndDate] = useState(dayjs().format("YYYY-MM-DD"));
  const { timezone: labTimezone = "Asia/Karachi" } = useLabBranding();

  // ALWAYS use UTC range for dashboard queries
  const { startUTC, endUTC } = getUtcRangeForPeriod(rangeOption, startDate, endDate, labTimezone);
  const { data, loading } = useOwnerDashboard(startUTC, endUTC);
  const { data: inventoryData, loading: inventoryLoading } = useInventoryStats(startUTC, endUTC);


  const inventoryStats = inventoryData || {
    totalItems: 0,
    lowStock: 0,
    expired: 0,
    criticalAlerts: 0,
    totalValue: 0,
    expiringIn30Days: 0,
    criticalAlertsList: [],
    zeroStock: 0,
    monthlyConsumption: 0,
    topConsumedItems: []
  };



  // Inventory alerts ko real data se replace karein
  const criticalAlerts = inventoryData?.criticalAlertsList?.slice(0, 3) || [];

  const selectedPeriod = {
    today: "today",
    yesterday: "yesterday",
    "7days": "this week",
    thisMonth: "this month",
    lastMonth: "last month",
    custom: "custom range"
  }[rangeOption] || "period";

  if (loading || !data) return <p className="text-muted">Loading dashboard...</p>;






  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
        <h1 className="font-bold text-3xl"> Welcome{user?.name ? `, ${user.name}` : ""}!</h1>
        <div className="flex gap-2 mt-2 sm:mt-0">
          <div className="mt-3"> {/* ✅ Nudges the filter downward slightly */}
            <DateRangeFilterBar
              rangeOption={rangeOption}
              setRangeOption={setRangeOption}
              startDate={startDate}
              setStartDate={setStartDate}
              endDate={endDate}
              setEndDate={setEndDate}
              labTimezone={labTimezone}
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard
          title="Total Tests"
          value={data.totalTests.value}
          description={selectedPeriod === "today"
            ? "Today"
            : `${data.totalTests.trend} more than previous ${selectedPeriod}`}
          trend={{ value: data.totalTests.trend, isPositive: true }}
          icon={Activity}
        />
        <StatCard
          title="Total Revenue"
          value={formatCurrency(data.revenue.value)}
          description={selectedPeriod === "today"
            ? "Today"
            : `${data.revenue.trend}% growth this ${selectedPeriod}`}
          trend={{ value: data.revenue.trend, isPositive: true }}
          icon={Banknote}
          iconColor="text-green-500"
        />
        <StatCard
          title="Active Patients"
          value={data.activePatients.value}
          description={`${data.activePatients.trend} new this ${selectedPeriod}`}
          trend={{ value: data.activePatients.trend, isPositive: true }}
          icon={Users}
          iconColor="text-lab-green"
        />
        <StatCard
          title="Average Test Cost"
          value={formatCurrency(data.avgTestCost.value)}
          description={`↑ ${data.avgTestCost.trend}% from last ${selectedPeriod}`}
          trend={{ value: data.avgTestCost.trend, isPositive: true }}
          icon={TrendingUp}
          iconColor="text-lab-teal"
        />
      </div>

      {/* Inventory Overview Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard
          title="Total Inventory Items"
          value={inventoryStats.totalItems}
          description="Across all categories"
          icon={Package}
          iconColor="text-blue-600"
        />
        <StatCard
          title="Low Stock Alerts"
          value={inventoryStats.lowStock}
          description="Items need restocking"
          trend={{ value: inventoryStats.lowStock, isPositive: false }}
          icon={AlertTriangle}
          iconColor="text-yellow-600"
        />
        <StatCard
          title="Expired Items"
          value={inventoryStats.expired}
          description="Require immediate attention"
          trend={{ value: inventoryStats.expired, isPositive: false }}
          icon={Clock}
          iconColor="text-red-600"
        />
        <StatCard
          title="Inventory Value"
          value={`$${inventoryStats.totalValue.toLocaleString()}`}
          description="Total stock worth"
          icon={DollarSign}
          iconColor="text-green-600"
        />
      </div>


      {/* Charts & Analytics Row */}
      <div className="grid gap-6 md:grid-cols-7 mb-6">
        <div className="md:col-span-4">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Revenue Overview</CardTitle>
              <CardDescription>Monthly revenue breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              <RevenueChart
                startDate={startUTC}
                endDate={endUTC}
                timezone={labTimezone}
              />


            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-3">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Top Tests</CardTitle>
              <CardDescription>By test name</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.departmentStats.map((test: any) => (
                  <div
                    key={test.testName}
                    className="flex justify-between items-center"
                  >
                    <div>
                      <p className="font-medium">{test.testName}</p>
                      <p className="text-sm text-muted-foreground">
                        {test.count} tests
                      </p>
                    </div>
                    <p className="font-medium">{formatCurrency(test.revenue)}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
      {/* Inventory Alerts & Quick Actions Row */}
      <div className="grid gap-6 md:grid-cols-3 mb-6">
        <Card className="border-l-4 border-l-red-500">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Critical Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {inventoryStats.criticalAlertsList && inventoryStats.criticalAlertsList.length > 0 ? (
                inventoryStats.criticalAlertsList.slice(0, 3).map((alert: any, idx: number) => (
                  <div className="flex justify-between items-start" key={idx}>
                    <div>
                      <p className="font-medium text-sm">{alert.itemName}</p>
                      <p className="text-xs text-muted-foreground">
                        {alert.severity === "expired"
                          ? `Expired ${Math.abs(alert.daysRemaining)} days ago`
                          : `Expires in ${alert.daysRemaining} days`}
                      </p>
                    </div>
                    <Badge
                      variant={
                        alert.severity === "expired"
                          ? "destructive"
                          : alert.severity === "critical"
                            ? "destructive"
                            : "secondary"
                      }
                      className="text-xs"
                    >
                      {alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)}
                    </Badge>
                  </div>
                ))
              ) : (
                <div className="text-xs text-muted-foreground">No critical alerts</div>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full mt-4"
              onClick={() => navigate("/inventory")}
            >
              View All Alerts
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Package className="h-5 w-5 text-blue-600" />
              Inventory Quick Stats
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Expiring in 30 days</span>
                <span className="font-medium text-yellow-600">{inventoryStats.expiringIn30Days}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Below reorder level</span>
                <span className="font-medium text-orange-600">{inventoryStats.lowStock}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Zero stock items</span>
                <span className="font-medium text-red-600">{inventoryStats.zeroStock || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Monthly consumption</span>
                <span className="font-medium text-green-600">
                  {formatCurrency(inventoryStats.monthlyConsumption || 0)}
                </span>
              </div>
            </div>
            <Button
              size="sm"
              className="w-full mt-4"
              onClick={() => navigate("/inventory")}
            >
              Manage Inventory
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              Top Consumed Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(inventoryStats.topConsumedItems && inventoryStats.topConsumedItems.length > 0)
                ? inventoryStats.topConsumedItems.slice(0, 3).map((item: any, idx: number) => (
                  <div className="flex justify-between items-center" key={idx}>
                    <div>
                      <p className="font-medium text-sm">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.qty} units this month</p>
                    </div>
                    <p className="text-xs font-medium">
                      {typeof item.price === "number" ? formatCurrency(item.price) : ""}
                    </p>
                  </div>
                ))
                : <div className="text-xs text-muted-foreground">No data available</div>
              }
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full mt-4"
            //onClick={() => navigate("/inventory?tab=consumption")}
            >
              View Consumption Report
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mb-6">
        {/* <Card>
          <CardHeader>
            <CardTitle>Staff Overview</CardTitle>
            <CardDescription>Performance and activity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-3 border rounded-md">
                <div className="flex justify-between">
                  <div>
                    <p className="font-medium">Technicians</p>
                    <p className="text-sm text-muted-foreground">8 active members</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">635 tests</p>
                    <p className="text-sm text-muted-foreground">this month</p>
                  </div>
                </div>
              </div>
              <div className="p-3 border rounded-md">
                <div className="flex justify-between">
                  <div>
                    <p className="font-medium">Receptionists</p>
                    <p className="text-sm text-muted-foreground">4 active members</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">328 patients</p>
                    <p className="text-sm text-muted-foreground">checked in</p>
                  </div>
                </div>
              </div>
              <div className="p-3 border rounded-md">
                <div className="flex justify-between">
                  <div>
                    <p className="font-medium">Lab Managers</p>
                    <p className="text-sm text-muted-foreground">2 active members</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">156 reports</p>
                    <p className="text-sm text-muted-foreground">approved</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card> */}
        <Card>
          <CardHeader>
            <CardTitle>Financial Summary</CardTitle>
            <CardDescription>Monthly breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-3 border rounded-md">
                <div className="flex justify-between">
                  <p className="font-medium">Total Revenue</p>
                  <p className="font-medium text-lab-blue">
                    {formatCurrency(data.financialSummary.totalRevenue)}
                  </p>
                </div>
              </div>
              <div className="p-3 border rounded-md">
                <div className="flex justify-between">
                  <p className="font-medium">Operational Costs</p>
                  <p className="font-medium text-red-500">
                    {formatCurrency(data.financialSummary.operationalCosts)}
                  </p>
                </div>
              </div>
              <div className="p-3 border rounded-md">
                <div className="flex justify-between">
                  <p className="font-medium">Staff Salaries</p>
                  <p className="font-medium text-red-500">
                    {formatCurrency(data.financialSummary.staffSalaries)}
                  </p>
                </div>
              </div>
              <div className="p-3 border rounded-md">
                <div className="flex justify-between">
                  <p className="font-medium">Dr Commission</p>
                  <p className="font-medium text-red-500">
                    {formatCurrency(data.financialSummary.doctorCommission)}
                  </p>
                </div>
              </div>
              <div className="p-3 border rounded-md">
                <div className="flex justify-between">
                  <p className="font-medium">Unpaid Amount</p>
                  <p className="font-medium text-red-500">
                    {formatCurrency(data.financialSummary.unpaidAmount)}
                  </p>
                </div>
              </div>
              <div className="p-3 border rounded-md bg-gray-50">
                <div className="flex justify-between">
                  <p className="font-medium">Net Profit</p>
                  <p className="font-medium text-green-600">
                    {formatCurrency(data.financialSummary.netProfit)}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Inventory Health Score</CardTitle>
            <CardDescription>Overall inventory status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center space-y-4">
              <div className="relative">
                <div className="w-24 h-24 mx-auto rounded-full border-8 border-green-500 flex items-center justify-center bg-green-50">
                  <span className="text-2xl font-bold text-green-600">92</span>
                </div>
                <p className="text-sm font-medium mt-2">Excellent Health</p>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Stock Coverage</span>
                  <span className="font-medium text-green-600">30+ days</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Waste Ratio</span>
                  <span className="font-medium text-green-600">2.3%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Turnover Rate</span>
                  <span className="font-medium text-green-600">8.5x</span>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => navigate("/inventory?view=analytics")}
              >
                View Detailed Analysis
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

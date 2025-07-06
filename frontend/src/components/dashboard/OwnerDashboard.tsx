import { useState } from "react";
import { Activity, Users, DollarSign, TrendingUp,Banknote  } from "lucide-react";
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


export function OwnerDashboard() {
  const { formatCurrency } = useLabFormat();
   const {user} = useAuth();
    // Centralized Date Filter State
      const [rangeOption, setRangeOption] = useState("7days");
      const [startDate, setStartDate] = useState(dayjs().subtract(6, "day").format("YYYY-MM-DD"));
      const [endDate, setEndDate] = useState(dayjs().format("YYYY-MM-DD"));
      const { timezone: labTimezone = "Asia/Karachi" } = useLabBranding();

      // ALWAYS use UTC range for dashboard queries
      const { startUTC, endUTC } = getUtcRangeForPeriod(rangeOption, startDate, endDate, labTimezone);
      const { data, loading } = useOwnerDashboard(startUTC, endUTC);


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
          value={data.totalTests.value  }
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
          icon={Banknote }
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

      <div className="grid gap-6 md:grid-cols-2 mb-6">
        <Card>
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
        </Card>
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
      </div>
    </div>
  );
}

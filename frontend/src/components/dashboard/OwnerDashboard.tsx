import { useEffect, useState } from "react";
import { Activity, FileText, Users, DollarSign, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatCard } from "@/components/dashboard/StatCard";
import { TestsOverviewChart } from "@/components/dashboard/TestsOverviewChart";
import { PendingReports } from "@/components/dashboard/PendingReports";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import { getTotalRevenue } from "@/lib/api/invoices"; // ✅ Make sure this exists
import { format } from "date-fns";
import {apiClient} from "@/lib/api";

export function OwnerDashboard() {
  const [userName, setUserName] = useState("Owner");

    const today = new Date();
    const formatInput = (d: Date) => d.toISOString().split("T")[0];

    const [rangeOption, setRangeOption] = useState("7days");
    const [startDate, setStartDate] = useState(formatInput(new Date(today.setDate(today.getDate() - 6))));
    const [endDate, setEndDate] = useState(formatInput(new Date()));
    const [totalRevenue, setTotalRevenue] = useState(0);




  // Fetch total revenue
     useEffect(() => {
       const fetchRevenue = async () => {
         const revenue = await getTotalRevenue(startDate, endDate);
         setTotalRevenue(revenue);
       };
       fetchRevenue();
     }, [startDate, endDate]);

  useEffect(() => {
    const storedUser = localStorage.getItem("labflow_user");
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        setUserName(parsed.name || "Owner");
      } catch (e) {
        console.error("Failed to parse user from localStorage", e);
      }
    }
  }, []);

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
        <h1 className="font-bold text-3xl">Hi, {userName}</h1>
        <div className="flex gap-2 mt-2 sm:mt-0">
          <DateRangeFilterBar
            rangeOption={rangeOption}
            setRangeOption={setRangeOption}
            startDate={startDate}
            setStartDate={setStartDate}
            endDate={endDate}
            setEndDate={setEndDate}
          />

        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard
          title="Total Tests"
          value={1284}
          description="32 today"
          trend={{ value: 15, isPositive: true }}
          icon={Activity}
        />
        <StatCard
          title="Total Revenue"
          value={`$${totalRevenue.toLocaleString()}`}
          description={`Filtered by ${rangeOption}`}
          trend={{ value: 12, isPositive: true }}
          icon={DollarSign}
          iconColor="text-green-500"
        />

        <StatCard
          title="Active Patients"
          value={245}
          description="18 new this month"
          trend={{ value: 8, isPositive: true }}
          icon={Users}
          iconColor="text-lab-green"
        />
        <StatCard
          title="Average Test Cost"
          value="$65"
          description="↑ $2 from last month"
          trend={{ value: 3, isPositive: true }}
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
              <div className="h-[300px] w-full bg-lab-lightBlue bg-opacity-30 rounded-md flex items-center justify-center">
                <p className="text-muted-foreground">Revenue chart will display here</p>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-3">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Test Distribution</CardTitle>
              <CardDescription>By department</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">Hematology</p>
                    <p className="text-sm text-muted-foreground">458 tests</p>
                  </div>
                  <p className="font-medium">$12,450</p>
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">Biochemistry</p>
                    <p className="text-sm text-muted-foreground">385 tests</p>
                  </div>
                  <p className="font-medium">$9,850</p>
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">Microbiology</p>
                    <p className="text-sm text-muted-foreground">215 tests</p>
                  </div>
                  <p className="font-medium">$5,650</p>
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">Pathology</p>
                    <p className="text-sm text-muted-foreground">132 tests</p>
                  </div>
                  <p className="font-medium">$4,500</p>
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">Immunology</p>
                    <p className="text-sm text-muted-foreground">94 tests</p>
                  </div>
                  <p className="font-medium">$2,650</p>
                </div>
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
                  <p className="font-medium text-lab-blue">$28,450</p>
                </div>
              </div>
              <div className="p-3 border rounded-md">
                <div className="flex justify-between">
                  <p className="font-medium">Operational Costs</p>
                  <p className="font-medium text-red-500">$12,850</p>
                </div>
              </div>
              <div className="p-3 border rounded-md">
                <div className="flex justify-between">
                  <p className="font-medium">Staff Salaries</p>
                  <p className="font-medium text-red-500">$8,450</p>
                </div>
              </div>
              <div className="p-3 border rounded-md bg-gray-50">
                <div className="flex justify-between">
                  <p className="font-medium">Net Profit</p>
                  <p className="font-medium text-green-600">$7,150</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

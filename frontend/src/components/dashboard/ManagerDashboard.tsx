import { Activity, Users, FileText, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { StatCard } from "@/components/dashboard/StatCard";
import { TestsOverviewChart } from "@/components/dashboard/TestsOverviewChart";
import { PendingReports } from "@/components/dashboard/PendingReports";

export function ManagerDashboard() {
  return (
    <div className="animate-fade-in">
      <h1 className="font-bold text-3xl mb-6">Lab Manager Dashboard</h1>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <StatCard
          title="Total Tests Today"
          value={42}
          description="12 pending approval"
          trend={{ value: 12, isPositive: true }}
          icon={Activity}
        />
        <StatCard
          title="Reports Generated"
          value={28}
          description="14 pending generation"
          trend={{ value: 5, isPositive: true }}
          icon={FileText}
          iconColor="text-lab-teal"
        />
        <StatCard
          title="Active Technicians"
          value={6}
          description="2 on break"
          trend={{ value: 0, isPositive: true }}
          icon={Users}
          iconColor="text-lab-green"
        />
        <StatCard
          title="Quality Alerts"
          value={3}
          description="Requires attention"
          trend={{ value: 1, isPositive: false }}
          icon={AlertTriangle}
          iconColor="text-yellow-500"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-7 mb-6">
        <div className="md:col-span-5">
          <TestsOverviewChart />
        </div>
        <div className="md:col-span-2">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Staff Performance</CardTitle>
              <CardDescription>Test processing metrics</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between mb-1">
                    <p className="text-sm font-medium">Dr. Sarah Johnson</p>
                    <p className="text-sm text-muted-foreground">18/20</p>
                  </div>
                  <Progress value={90} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <p className="text-sm font-medium">Dr. David Kim</p>
                    <p className="text-sm text-muted-foreground">15/20</p>
                  </div>
                  <Progress value={75} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <p className="text-sm font-medium">Dr. Lisa Chen</p>
                    <p className="text-sm text-muted-foreground">12/20</p>
                  </div>
                  <Progress value={60} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <p className="text-sm font-medium">Dr. James Wilson</p>
                    <p className="text-sm text-muted-foreground">16/20</p>
                  </div>
                  <Progress value={80} className="h-2" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mb-6">
        <PendingReports />
        <Card>
          <CardHeader>
            <CardTitle>Test Quality Control</CardTitle>
            <CardDescription>Recent QC results by department</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-3 border rounded-md">
                <div className="flex justify-between mb-1">
                  <p className="font-medium">Hematology</p>
                  <p className="text-green-600 font-medium">Passed</p>
                </div>
                <p className="text-sm text-muted-foreground">Last check: Today, 9:15 AM</p>
                <Progress value={98} className="h-2 mt-2" />
              </div>
              <div className="p-3 border rounded-md">
                <div className="flex justify-between mb-1">
                  <p className="font-medium">Biochemistry</p>
                  <p className="text-green-600 font-medium">Passed</p>
                </div>
                <p className="text-sm text-muted-foreground">Last check: Today, 8:30 AM</p>
                <Progress value={95} className="h-2 mt-2" />
              </div>
              <div className="p-3 border rounded-md">
                <div className="flex justify-between mb-1">
                  <p className="font-medium">Microbiology</p>
                  <p className="text-yellow-600 font-medium">Warning</p>
                </div>
                <p className="text-sm text-muted-foreground">Last check: Today, 10:00 AM</p>
                <Progress value={87} className="h-2 mt-2" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

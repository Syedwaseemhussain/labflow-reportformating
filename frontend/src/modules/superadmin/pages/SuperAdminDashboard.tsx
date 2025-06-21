import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Building,
  DollarSign,
  TrendingUp,
  Plus,
  Bell,
  BarChart3,
  UserPlus,
  Handshake
} from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, BarChart, Bar } from "recharts";

const monthlyGrowthData = [
  { month: "Jan", labs: 12, revenue: 45000, users: 156 },
  { month: "Feb", labs: 18, revenue: 52000, users: 234 },
  { month: "Mar", labs: 25, revenue: 68000, users: 345 },
  { month: "Apr", labs: 32, revenue: 78000, users: 423 },
  { month: "May", labs: 38, revenue: 89000, users: 512 },
  { month: "Jun", labs: 45, revenue: 95000, users: 634 }
];

const recentActivities = [
  { action: "New Lab Added", lab: "City Medical Lab", time: "2 hours ago", type: "success" },
  { action: "Payment Received", lab: "Al-Shifa Diagnostics", time: "4 hours ago", type: "success" },
  { action: "Lab Suspended", lab: "Quick Test Center", time: "1 day ago", type: "warning" },
  { action: "Support Ticket", lab: "Metro Lab", time: "2 days ago", type: "info" }
];

export default function SuperAdminDashboard() {
  const [selectedTimeframe, setSelectedTimeframe] = useState("6m");

  const chartConfig = {
    labs: { label: "Labs", color: "#0A2463" },
    revenue: { label: "Revenue", color: "#008080" },
    users: { label: "Users", color: "#FFD700" }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Super Admin Dashboard</h1>
            <p className="text-gray-600">Manage your LabFlow platform</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="gap-2">
              <Bell className="h-4 w-4" />
              Send Notice
            </Button>
            <Button className="gap-2 bg-[#0A2463] hover:bg-[#0A2463]/90">
              <Plus className="h-4 w-4" />
              Add Lab
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="border-l-4 border-l-[#0A2463]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Labs</p>
                  <p className="text-3xl font-bold text-gray-900">45</p>
                  <p className="text-sm text-green-600">+12% from last month</p>
                </div>
                <Building className="h-12 w-12 text-[#0A2463]" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-[#008080]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Users</p>
                  <p className="text-3xl font-bold text-gray-900">634</p>
                  <p className="text-sm text-green-600">+18% from last month</p>
                </div>
                <Users className="h-12 w-12 text-[#008080]" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-[#FFD700]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Monthly Revenue</p>
                  <p className="text-3xl font-bold text-gray-900">$95K</p>
                  <p className="text-sm text-green-600">+8% from last month</p>
                </div>
                <DollarSign className="h-12 w-12 text-[#FFD700]" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Referral Partners</p>
                  <p className="text-3xl font-bold text-gray-900">23</p>
                  <p className="text-sm text-green-600">+5 new this month</p>
                </div>
                <Handshake className="h-12 w-12 text-green-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Growth Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Platform Growth
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyGrowthData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      type="monotone"
                      dataKey="labs"
                      stroke="#0A2463"
                      strokeWidth={3}
                      name="Labs"
                    />
                    <Line
                      type="monotone"
                      dataKey="users"
                      stroke="#008080"
                      strokeWidth={3}
                      name="Users"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>

          {/* Revenue Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Revenue Trends
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyGrowthData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="revenue" fill="#FFD700" name="Revenue ($)" />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activities & Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activities */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Recent Activities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivities.map((activity, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-gray-50">
                    <div>
                      <p className="font-medium text-gray-900">{activity.action}</p>
                      <p className="text-sm text-gray-600">{activity.lab}</p>
                    </div>
                    <div className="text-right">
                      <Badge
                        variant={activity.type === 'success' ? 'default' :
                                activity.type === 'warning' ? 'destructive' : 'secondary'}
                      >
                        {activity.type}
                      </Badge>
                      <p className="text-xs text-gray-500 mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full justify-start gap-2" variant="outline">
                <Building className="h-4 w-4" />
                Manage Labs
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <Users className="h-4 w-4" />
                User Management
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <DollarSign className="h-4 w-4" />
                Billing & Plans
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <Handshake className="h-4 w-4" />
                Referral Partners
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <BarChart3 className="h-4 w-4" />
                Analytics
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <Bell className="h-4 w-4" />
                Support Tickets
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
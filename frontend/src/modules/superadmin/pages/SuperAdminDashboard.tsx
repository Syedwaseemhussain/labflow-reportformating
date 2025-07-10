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
  Handshake,
  AlertTriangle,
  Activity,
  Globe,
  Shield,
  Settings,
  HelpCircle,
  Database
} from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from "recharts";

const monthlyGrowthData = [
  { month: "Jan", labs: 12, revenue: 45000, users: 156 },
  { month: "Feb", labs: 18, revenue: 52000, users: 234 },
  { month: "Mar", labs: 25, revenue: 68000, users: 345 },
  { month: "Apr", labs: 32, revenue: 78000, users: 423 },
  { month: "May", labs: 38, revenue: 89000, users: 512 },
  { month: "Jun", labs: 45, revenue: 95000, users: 634 }
];

const recentActivities = [
  { action: "New Lab Added", lab: "City Medical Lab", time: "2 hours ago", type: "success", icon: Building },
  { action: "Payment Received", lab: "Al-Shifa Diagnostics", time: "4 hours ago", type: "success", icon: DollarSign },
  { action: "Lab Suspended", lab: "Quick Test Center", time: "1 day ago", type: "warning", icon: AlertTriangle },
  { action: "Support Ticket", lab: "Metro Lab", time: "2 days ago", type: "info", icon: HelpCircle },
  { action: "Referral Completed", lab: "Tech Solutions -> New Lab", time: "3 days ago", type: "success", icon: Handshake }
];

const platformStats = [
  { name: "Active Labs", value: 45, color: "#0A2463" },
  { name: "Trial Labs", value: 12, color: "#FFD700" },
  { name: "Suspended", value: 8, color: "#FF6B6B" },
  { name: "Inactive", value: 5, color: "#95A5A6" }
];

const alertsData = [
  { type: "Payment Overdue", count: 3, color: "destructive" },
  { type: "Trial Expiring", count: 7, color: "warning" },
  { type: "Support Urgent", count: 2, color: "destructive" },
  { type: "System Health", count: 1, color: "secondary" }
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
            <p className="text-gray-600">Manage your LabFlow platform ecosystem</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="gap-2">
              <Bell className="h-4 w-4" />
              System Alerts
              <Badge variant="destructive" className="ml-1">5</Badge>
            </Button>
            <Button className="gap-2 bg-[#0A2463] hover:bg-[#0A2463]/90">
              <Plus className="h-4 w-4" />
              Add Lab
            </Button>
          </div>
        </div>

        {/* System Alerts Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {alertsData.map((alert, index) => (
            <Card key={index} className="border-l-4 border-l-red-500">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">{alert.type}</p>
                    <p className="text-2xl font-bold">{alert.count}</p>
                  </div>
                  <Badge variant={alert.color as any}>{alert.count}</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <Card className="border-l-4 border-l-[#0A2463]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Labs</p>
                  <p className="text-3xl font-bold text-gray-900">70</p>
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
                  <p className="text-sm font-medium text-gray-600">Platform Users</p>
                  <p className="text-3xl font-bold text-gray-900">2,847</p>
                  <p className="text-sm text-green-600">+23% from last month</p>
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
                  <p className="text-3xl font-bold text-gray-900">$127K</p>
                  <p className="text-sm text-green-600">+15% from last month</p>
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

          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Support Tickets</p>
                  <p className="text-3xl font-bold text-gray-900">34</p>
                  <p className="text-sm text-yellow-600">8 urgent</p>
                </div>
                <HelpCircle className="h-12 w-12 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Growth Chart */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Platform Growth Analytics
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

          {/* Platform Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Labs by Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={platformStats}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {platformStats.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <ChartTooltip />
                  </PieChart>
                </ResponsiveContainer>
              </ChartContainer>
            </CardContent>
          </Card>
        </div>

        {/* Activity Feed & Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activities */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Recent Platform Activities
                </span>
                <Button variant="outline" size="sm">View All</Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivities.map((activity, index) => (
                  <div key={index} className="flex items-center gap-4 p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                    <div className={`p-2 rounded-full ${
                      activity.type === 'success' ? 'bg-green-100 text-green-600' :
                      activity.type === 'warning' ? 'bg-yellow-100 text-yellow-600' :
                      'bg-blue-100 text-blue-600'
                    }`}>
                      <activity.icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1">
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

          {/* Super Admin Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Super Admin Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full justify-start gap-2" variant="outline">
                <Building className="h-4 w-4" />
                Manage All Labs
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <Users className="h-4 w-4" />
                Platform Users
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <DollarSign className="h-4 w-4" />
                Billing & Subscriptions
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <Handshake className="h-4 w-4" />
                Referral Management
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <HelpCircle className="h-4 w-4" />
                Support Center
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <Database className="h-4 w-4" />
                Global Data Manager
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <Shield className="h-4 w-4" />
                Security & Audit
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <Globe className="h-4 w-4" />
                Platform Settings
              </Button>
              <Button className="w-full justify-start gap-2" variant="outline">
                <BarChart3 className="h-4 w-4" />
                Analytics Hub
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Platform Health Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Platform Health & System Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <div>
                  <p className="font-medium">Database</p>
                  <p className="text-sm text-gray-600">Operational</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <div>
                  <p className="font-medium">API Services</p>
                  <p className="text-sm text-gray-600">Healthy</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-yellow-50 rounded-lg">
                <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                <div>
                  <p className="font-medium">Email Service</p>
                  <p className="text-sm text-gray-600">Degraded</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <div>
                  <p className="font-medium">File Storage</p>
                  <p className="text-sm text-gray-600">Operational</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
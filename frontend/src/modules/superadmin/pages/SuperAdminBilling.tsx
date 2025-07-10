import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  DollarSign,
  Search,
  Download,
  CreditCard,
  AlertCircle,
  TrendingUp,
  Calendar,
  FileText,
  Building
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const billingData = [
  {
    id: 1,
    labName: "City Medical Lab",
    plan: "Premium",
    amount: 299,
    status: "Paid",
    nextBilling: "2024-07-15",
    lastPayment: "2024-06-15",
    invoiceNumber: "INV-2024-001"
  },
  {
    id: 2,
    labName: "Al-Shifa Diagnostics",
    plan: "Standard",
    amount: 199,
    status: "Overdue",
    nextBilling: "2024-06-20",
    lastPayment: "2024-05-20",
    invoiceNumber: "INV-2024-002"
  },
  {
    id: 3,
    labName: "Quick Test Center",
    plan: "Basic",
    amount: 99,
    status: "Trial",
    nextBilling: "2024-07-10",
    lastPayment: "N/A",
    invoiceNumber: "N/A"
  }
];

export default function SuperAdminBilling() {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredBilling = billingData.filter(billing =>
    billing.labName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Paid": return "bg-green-100 text-green-800";
      case "Overdue": return "bg-red-100 text-red-800";
      case "Trial": return "bg-yellow-100 text-yellow-800";
      case "Pending": return "bg-blue-100 text-blue-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Billing & Subscriptions</h1>
            <p className="text-gray-600">Manage subscriptions and billing across all labs</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="gap-2">
              <Download className="h-4 w-4" />
              Export Report
            </Button>
            <Button className="bg-[#0A2463] hover:bg-[#0A2463]/90">
              <FileText className="h-4 w-4 mr-2" />
              Generate Invoice
            </Button>
          </div>
        </div>

        {/* Revenue Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Monthly Revenue</p>
                  <p className="text-3xl font-bold text-gray-900">$127,500</p>
                  <p className="text-sm text-green-600">+15% from last month</p>
                </div>
                <DollarSign className="h-12 w-12 text-[#FFD700]" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Subscriptions</p>
                  <p className="text-3xl font-bold text-green-600">45</p>
                </div>
                <CreditCard className="h-12 w-12 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Overdue Payments</p>
                  <p className="text-3xl font-bold text-red-600">8</p>
                </div>
                <AlertCircle className="h-12 w-12 text-red-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Trial Accounts</p>
                  <p className="text-3xl font-bold text-[#008080]">12</p>
                </div>
                <Calendar className="h-12 w-12 text-[#008080]" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card>
          <CardContent className="p-6">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search labs by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Billing Table */}
        <Card>
          <CardHeader>
            <CardTitle>Subscription Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lab</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Next Billing</TableHead>
                  <TableHead>Last Payment</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBilling.map((billing) => (
                  <TableRow key={billing.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Building className="h-8 w-8 text-[#0A2463]" />
                        <div>
                          <p className="font-medium">{billing.labName}</p>
                          <p className="text-sm text-gray-600">{billing.invoiceNumber}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{billing.plan}</Badge>
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">${billing.amount}/month</span>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(billing.status)}>
                        {billing.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{billing.nextBilling}</TableCell>
                    <TableCell>{billing.lastPayment}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                          View Invoice
                        </Button>
                        {billing.status === "Overdue" && (
                          <Button size="sm" className="bg-red-600 hover:bg-red-700">
                            Send Reminder
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
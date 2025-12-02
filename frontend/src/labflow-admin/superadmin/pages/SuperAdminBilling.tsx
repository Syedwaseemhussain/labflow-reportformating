import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Building, 
  FileText, 
  Search, 
  CreditCard, 
  Users, 
  Calendar,
  TrendingUp,
  Send,
  Download,
  Filter,
  RefreshCw
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InvoiceData } from "../../labflow-invoices/types/invoice";
import { getAllLabs, generateInvoice } from "@superadmin/api/labsAdminApi";
import { apiClient } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
//import InvoiceGenerator from "@/labflow-admin/labflow-invoices/components/InvoiceGenerator";

type Lab = { id: string; name: string; code: string };
type BillingLab = {
  createdAt: string | number | Date;
  id: string;
  labName: string;
  plan: string;
  amount: number;
  status: string;
  nextBillingDate: string;
  lastPaymentDate: string;
  invoiceNumber?: string;
};

type StatsResponse = {
  totalRevenue: number;
  statusCounts: { _id: string; count: number }[];
  planCounts: { _id: string; count: number }[];
  upcomingRenewals: number;
};

export default function SuperAdminBilling() {
  const [searchTerm, setSearchTerm] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [labs, setLabs] = useState<Lab[]>([]);
  const [billingLabs, setBillingLabs] = useState<BillingLab[]>([]);
  const [stats, setStats] = useState<StatsResponse>({
    totalRevenue: 0,
    statusCounts: [],
    planCounts: [],
    upcomingRenewals: 0,
  });
  const [selectedLabId, setSelectedLabId] = useState("");
  const [invoicePreview, setInvoicePreview] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [labsData, billingRes, statsRes] = await Promise.all([
        getAllLabs({}),
        apiClient.get("billing"),
        apiClient.get("billing/stats")
      ]);

      // Set Labs
      setLabs(
        labsData.map((l: any) => ({
          id: l._id || l.id,
          name: l.name || l.labName,
          code: l.code || "LAB",
        }))
      );

      // Set Billing Data
      const flatBilling: BillingLab[] = billingRes.data.map((b: any) => ({
        id: b._id,
        labName: b.labName,
        plan: b.plan,
        amount: b.amount,
        status: b.status,
        nextBillingDate: b.nextBillingDate,
        lastPaymentDate: b.lastPaymentDate || b.createdAt,
        invoiceNumber: b.invoiceNumber || "N/A",
        createdAt: b.createdAt,
      }));

      setBillingLabs(flatBilling);
      setStats(statsRes.data);

    } catch (e) {
      console.error(e);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch billing data",
      });
    }
    setLoading(false);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadInitialData();
    setRefreshing(false);
    toast({
      title: "Refreshed",
      description: "Billing data updated successfully",
    });
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'default';
      case 'PAID': return 'default';
      case 'PENDING': return 'secondary';
      case 'OVERDUE': return 'destructive';
      case 'TRIAL': return 'outline';
      case 'EXPIRED': return 'destructive';
      default: return 'secondary';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'text-green-600 bg-green-50 border-green-200';
      case 'PAID': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'PENDING': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'OVERDUE': return 'text-red-600 bg-red-50 border-red-200';
      case 'TRIAL': return 'text-purple-600 bg-purple-50 border-purple-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getPlanColor = (plan: string) => {
    switch (plan) {
      case 'Premium': return 'text-purple-600 bg-purple-50 border-purple-200';
      case 'Standard': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'Basic': return 'text-green-600 bg-green-50 border-green-200';
      case 'Trial': return 'text-gray-600 bg-gray-50 border-gray-200';
      case 'Enterprise': return 'text-orange-600 bg-orange-50 border-orange-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  // Filter billing data
  const filterBilling = billingLabs.filter((b) => {
    const matchesSearch = b.labName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPlan = planFilter === "all" || b.plan === planFilter;
    const matchesStatus = statusFilter === "all" || b.status === statusFilter;
    
    return matchesSearch && matchesPlan && matchesStatus;
  });

  const handleGenerateInvoice = async (labId?: string) => {
    const targetLabId = labId || selectedLabId;
    
    if (!targetLabId) {
      toast({
        variant: "destructive",
        title: "Select Lab",
        description: "Please select a lab first",
      });
      return;
    }

    setLoading(true);
    try {
      const billingRecord = billingLabs.find((b) => b.id === targetLabId);
      if (!billingRecord?.invoiceNumber || billingRecord.invoiceNumber === "N/A") {
        toast({
          variant: "destructive",
          title: "Cannot Generate",
          description: "Lab has no billing/invoice record yet",
        });
        setLoading(false);
        return;
      }

      const invData = await generateInvoice(targetLabId);
      setInvoicePreview(invData);
      toast({
        title: "Success",
        description: "Invoice generated successfully",
      });
    } catch (e) {
      console.error(e);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Invoice generation failed",
      });
    }
    setLoading(false);
  };

  const handleSendInvoice = async (labId: string) => {
    // Implement email sending logic here
    toast({
      title: "Invoice Sent",
      description: "Invoice has been sent to the lab owner",
    });
  };

  const handleDownloadInvoice = (labId: string) => {
    // Implement download logic here
    toast({
      title: "Download Started",
      description: "Invoice download initiated",
    });
  };

  const getDaysUntilDue = (nextBillingDate: string) => {
    const due = new Date(nextBillingDate);
    const today = new Date();
    const diffTime = due.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  return (
      <div className="space-y-6 p-6">
        {/* HEADER */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Billing & Subscriptions
            </h1>
            <p className="text-gray-600">
              Manage SaaS billing across all tenant labs
            </p>
          </div>
          <Button onClick={handleRefresh} disabled={refreshing} variant="outline">
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>

        {/* STATS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <CreditCard className="h-8 w-8 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                  <p className="text-2xl font-bold">Rs {stats.totalRevenue?.toLocaleString()}</p>
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    +12% from last month
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-green-50 to-green-100 border-green-200">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <Users className="h-8 w-8 text-green-600" />
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Labs</p>
                  <p className="text-2xl font-bold">
                    {stats.statusCounts.find(s => s._id === "ACTIVE")?.count || 0}
                  </p>
                  <p className="text-xs text-gray-500">Currently active</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <CreditCard className="h-8 w-8 text-purple-600" />
                <div>
                  <p className="text-sm font-medium text-gray-600">Paid Labs</p>
                  <p className="text-2xl font-bold">
                    {stats.statusCounts.find(s => s._id === "PAID")?.count || 0}
                  </p>
                  <p className="text-xs text-gray-500">Subscription active</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <Calendar className="h-8 w-8 text-orange-600" />
                <div>
                  <p className="text-sm font-medium text-gray-600">Upcoming Renewals</p>
                  <p className="text-2xl font-bold">{stats.upcomingRenewals}</p>
                  <p className="text-xs text-gray-500">Next 7 days</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* SEARCH AND FILTERS */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search labs by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="flex gap-2">
                <Select value={planFilter} onValueChange={setPlanFilter}>
                  <SelectTrigger className="w-[150px]">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Plan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Plans</SelectItem>
                    <SelectItem value="Trial">Trial</SelectItem>
                    <SelectItem value="Basic">Basic</SelectItem>
                    <SelectItem value="Standard">Standard</SelectItem>
                    <SelectItem value="Premium">Premium</SelectItem>
                    <SelectItem value="Enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[150px]">
                    <Filter className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="PAID">Paid</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="OVERDUE">Overdue</SelectItem>
                    <SelectItem value="TRIAL">Trial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* QUICK INVOICE GENERATION */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Quick Invoice Generation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={selectedLabId} onValueChange={setSelectedLabId}>
              <SelectTrigger>
                <SelectValue placeholder="Select tenant lab to generate invoice" />
              </SelectTrigger>
              <SelectContent>
                {labs.map((lab) => (
                  <SelectItem key={lab.id} value={lab.id}>
                    {lab.name} ({lab.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              disabled={!selectedLabId || loading}
              onClick={() => handleGenerateInvoice()}
              className="w-full gap-2 bg-[#0A2463] hover:bg-[#0A2463]/90"
            >
              <FileText className="h-4 w-4" />
              {loading ? "Generating..." : "Generate Invoice"}
            </Button>
          </CardContent>
        </Card>

        {/* BILLING TABLE */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Subscription Overview</CardTitle>
            <Badge variant="secondary" className="ml-2">
              {filterBilling.length} labs
            </Badge>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="h-12 bg-gray-200 animate-pulse rounded" />
                ))}
              </div>
            ) : filterBilling.length === 0 ? (
              <div className="text-center py-12">
                <Building className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg mb-2">No billing records found</p>
                <p className="text-gray-400 text-sm mb-4">
                  {searchTerm || planFilter !== "all" || statusFilter !== "all" 
                    ? "Try adjusting your filters" 
                    : "No labs have billing records yet"}
                </p>
                <Button variant="outline" onClick={handleRefresh}>
                  Refresh Data
                </Button>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Lab</TableHead>
                      <TableHead>Plan</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Next Billing</TableHead>
                      <TableHead>Last Payment</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {filterBilling.map((lab) => {
                      const daysUntilDue = getDaysUntilDue(lab.nextBillingDate);
                      return (
                        <TableRow key={lab.id} className="hover:bg-gray-50/50">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Building className="h-5 w-5 text-[#0A2463]" />
                              <div>
                                <p className="font-medium">{lab.labName}</p>
                                <p className="text-xs text-gray-500">{lab.id.slice(-8)}</p>
                              </div>
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <Badge variant="outline" className={getPlanColor(lab.plan)}>
                              {lab.plan}
                            </Badge>
                          </TableCell>
                          
                          <TableCell>
                            <div>
                              <p className="font-medium">Rs {lab.amount?.toLocaleString()}</p>
                              <p className="text-xs text-gray-500">/month</p>
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <Badge variant="outline" className={getStatusColor(lab.status)}>
                              {lab.status}
                            </Badge>
                            {daysUntilDue <= 7 && daysUntilDue > 0 && (
                              <p className="text-xs text-orange-600 mt-1">
                                {daysUntilDue} days left
                              </p>
                            )}
                          </TableCell>
                          
                          <TableCell>
                            <p className="font-medium">
                              {new Date(lab.nextBillingDate).toLocaleDateString()}
                            </p>
                            <p className="text-xs text-gray-500">
                              {daysUntilDue > 0 ? `${daysUntilDue} days` : 'Overdue'}
                            </p>
                          </TableCell>
                          
                          <TableCell>
                            {lab.lastPaymentDate ? (
                              <>
                                <p className="font-medium">
                                  {new Date(lab.lastPaymentDate).toLocaleDateString()}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {new Date(lab.lastPaymentDate).toLocaleTimeString()}
                                </p>
                              </>
                            ) : (
                              <span className="text-gray-400">Never</span>
                            )}
                          </TableCell>
                          
                          <TableCell>
                            <div className="flex justify-end gap-2">
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => handleGenerateInvoice(lab.id)}
                                disabled={!lab.invoiceNumber || lab.invoiceNumber === "N/A"}
                              >
                                <FileText className="h-3 w-3" />
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => handleSendInvoice(lab.id)}
                              >
                                <Send className="h-3 w-3" />
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => handleDownloadInvoice(lab.id)}
                              >
                                <Download className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* INVOICE PREVIEW */}
        {invoicePreview && (
          <Card className="border-blue-200 border-2">
            <CardHeader className="bg-blue-50">
              <CardTitle className="flex items-center gap-2 text-blue-700">
                <FileText className="h-5 w-5" />
                Invoice Preview
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <InvoiceGenerator data={invoicePreview} onPrint={() => window.print()} />
            </CardContent>
          </Card>
        )}
      </div>

  );
}
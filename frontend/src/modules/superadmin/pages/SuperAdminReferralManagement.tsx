import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Handshake,
  Users,
  DollarSign,
  Plus,
  Search,
  Eye,
  Edit,
  TrendingUp,
  Phone,
  Mail,
  Calendar,
  Percent
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const referralPartnersData = [
  {
    id: 1,
    name: "Muhammad Shahid",
    email: "shahid@techsolutions.com",
    phone: "+92-300-1234567",
    company: "Tech Solutions Pakistan",
    commissionRate: 15,
    totalReferrals: 8,
    successfulReferrals: 6,
    totalCommission: 12500,
    pendingCommission: 2500,
    joinDate: "2024-01-15",
    status: "Active",
    lastActivity: "2 days ago"
  },
  {
    id: 2,
    name: "Fatima Ali",
    email: "fatima@digitalmarketing.pk",
    phone: "+92-301-2345678",
    company: "Digital Marketing Hub",
    commissionRate: 12,
    totalReferrals: 12,
    successfulReferrals: 9,
    totalCommission: 18750,
    pendingCommission: 3750,
    joinDate: "2024-02-10",
    status: "Active",
    lastActivity: "1 day ago"
  },
  {
    id: 3,
    name: "Ahmed Hassan",
    email: "ahmed@consultech.com",
    phone: "+92-302-3456789",
    company: "ConsulTech Services",
    commissionRate: 20,
    totalReferrals: 5,
    successfulReferrals: 4,
    totalCommission: 16000,
    pendingCommission: 4000,
    joinDate: "2024-03-05",
    status: "Active",
    lastActivity: "5 days ago"
  }
];

const referralCommissionData = [
  { month: "Jan", amount: 8500, referrals: 3 },
  { month: "Feb", amount: 12000, referrals: 5 },
  { month: "Mar", amount: 15500, referrals: 7 },
  { month: "Apr", amount: 18750, referrals: 8 },
  { month: "May", amount: 22000, referrals: 11 },
  { month: "Jun", amount: 25500, referrals: 13 }
];

export default function SuperAdminReferralManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newPartner, setNewPartner] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    commissionRate: "",
    notes: ""
  });

  const filteredPartners = referralPartnersData.filter(partner =>
    partner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    partner.company.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalCommissionPaid = referralPartnersData.reduce((sum, partner) => sum + partner.totalCommission, 0);
  const totalPendingCommission = referralPartnersData.reduce((sum, partner) => sum + partner.pendingCommission, 0);
  const totalReferrals = referralPartnersData.reduce((sum, partner) => sum + partner.totalReferrals, 0);
  const successfulReferrals = referralPartnersData.reduce((sum, partner) => sum + partner.successfulReferrals, 0);

  const handleAddPartner = () => {
    console.log("Adding new partner:", newPartner);
    setIsAddDialogOpen(false);
    setNewPartner({ name: "", email: "", phone: "", company: "", commissionRate: "", notes: "" });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Referral Management</h1>
            <p className="text-gray-600">Manage referral partners and commission tracking</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#0A2463] hover:bg-[#0A2463]/90">
                <Plus className="h-4 w-4 mr-2" />
                Add Referral Partner
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Referral Partner</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={newPartner.name}
                    onChange={(e) => setNewPartner({...newPartner, name: e.target.value})}
                    placeholder="Enter partner's name"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newPartner.email}
                    onChange={(e) => setNewPartner({...newPartner, email: e.target.value})}
                    placeholder="partner@example.com"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={newPartner.phone}
                    onChange={(e) => setNewPartner({...newPartner, phone: e.target.value})}
                    placeholder="+92-300-1234567"
                  />
                </div>
                <div>
                  <Label htmlFor="company">Company</Label>
                  <Input
                    id="company"
                    value={newPartner.company}
                    onChange={(e) => setNewPartner({...newPartner, company: e.target.value})}
                    placeholder="Company name"
                  />
                </div>
                <div>
                  <Label htmlFor="commission">Commission Rate (%)</Label>
                  <Select value={newPartner.commissionRate} onValueChange={(value) => setNewPartner({...newPartner, commissionRate: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select commission rate" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="10">10%</SelectItem>
                      <SelectItem value="12">12%</SelectItem>
                      <SelectItem value="15">15%</SelectItem>
                      <SelectItem value="20">20%</SelectItem>
                      <SelectItem value="25">25%</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    value={newPartner.notes}
                    onChange={(e) => setNewPartner({...newPartner, notes: e.target.value})}
                    placeholder="Any additional notes about this partner"
                    rows={3}
                  />
                </div>
                <div className="flex gap-2 pt-4">
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button onClick={handleAddPartner} className="flex-1 bg-[#0A2463]">
                    Add Partner
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="border-l-4 border-l-[#0A2463]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Partners</p>
                  <p className="text-3xl font-bold text-gray-900">{referralPartnersData.length}</p>
                </div>
                <Handshake className="h-12 w-12 text-[#0A2463]" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-[#008080]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Referrals</p>
                  <p className="text-3xl font-bold text-gray-900">{totalReferrals}</p>
                  <p className="text-sm text-green-600">{successfulReferrals} successful</p>
                </div>
                <Users className="h-12 w-12 text-[#008080]" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-[#FFD700]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Commission Paid</p>
                  <p className="text-3xl font-bold text-gray-900">${totalCommissionPaid.toLocaleString()}</p>
                </div>
                <DollarSign className="h-12 w-12 text-[#FFD700]" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Pending Commission</p>
                  <p className="text-3xl font-bold text-gray-900">${totalPendingCommission.toLocaleString()}</p>
                </div>
                <TrendingUp className="h-12 w-12 text-green-500" />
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
                placeholder="Search partners by name or company..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Partners List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredPartners.map((partner) => (
            <Card key={partner.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-lg">{partner.name}</h3>
                    <p className="text-sm text-gray-600">{partner.company}</p>
                  </div>
                  <Badge className="bg-green-100 text-green-800">
                    {partner.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600 truncate">{partner.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">{partner.phone}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <p className="text-lg font-bold text-[#0A2463]">{partner.commissionRate}%</p>
                    <p className="text-xs text-gray-600">Commission Rate</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-[#008080]">{partner.successfulReferrals}/{partner.totalReferrals}</p>
                    <p className="text-xs text-gray-600">Success Rate</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Commission:</span>
                    <span className="font-medium">${partner.totalCommission.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Pending:</span>
                    <span className="font-medium text-[#FFD700]">${partner.pendingCommission.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Last Activity:</span>
                    <span className="text-sm">{partner.lastActivity}</span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    <Eye className="h-4 w-4 mr-1" />
                    View Details
                  </Button>
                  <Button variant="outline" size="sm" className="flex-1">
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button size="sm" className="bg-[#FFD700] hover:bg-[#FFD700]/90 text-black">
                    Pay Commission
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Commission Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Referral Commission Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Month</th>
                    <th className="text-left p-2">Referrals</th>
                    <th className="text-left p-2">Commission Paid</th>
                    <th className="text-left p-2">Growth</th>
                  </tr>
                </thead>
                <tbody>
                  {referralCommissionData.map((data, index) => (
                    <tr key={data.month} className="border-b hover:bg-gray-50">
                      <td className="p-2 font-medium">{data.month}</td>
                      <td className="p-2">{data.referrals}</td>
                      <td className="p-2">${data.amount.toLocaleString()}</td>
                      <td className="p-2">
                        {index > 0 && (
                          <span className="text-green-600">
                            +{(((data.amount - referralCommissionData[index-1].amount) / referralCommissionData[index-1].amount) * 100).toFixed(1)}%
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Building,
  Users,
  Search,
  Filter,
  MoreVertical,
  Eye,
  Edit,
  Pause,
  Trash,
  DollarSign,
  Calendar,
  MapPin
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const labsData = [
  {
    id: 1,
    name: "City Medical Lab",
    owner: "Dr. Ahmed Khan",
    email: "ahmed@citymedical.com",
    phone: "+92-300-1234567",
    address: "Karachi, Pakistan",
    plan: "Premium",
    status: "Active",
    userCount: 25,
    patientsCount: 1234,
    monthlyRevenue: 15000,
    joinDate: "2024-01-15",
    expiryDate: "2024-12-15",
    logo: "/placeholder.svg"
  },
  {
    id: 2,
    name: "Al-Shifa Diagnostics",
    owner: "Dr. Sarah Ali",
    email: "sarah@alshifa.com",
    phone: "+92-301-2345678",
    address: "Lahore, Pakistan",
    plan: "Standard",
    status: "Active",
    userCount: 18,
    patientsCount: 892,
    monthlyRevenue: 8500,
    joinDate: "2024-02-20",
    expiryDate: "2024-11-20",
    logo: "/placeholder.svg"
  },
  {
    id: 3,
    name: "Quick Test Center",
    owner: "Dr. Hassan Shah",
    email: "hassan@quicktest.com",
    phone: "+92-302-3456789",
    address: "Islamabad, Pakistan",
    plan: "Basic",
    status: "Suspended",
    userCount: 8,
    patientsCount: 456,
    monthlyRevenue: 3200,
    joinDate: "2024-03-10",
    expiryDate: "2024-09-10",
    logo: "/placeholder.svg"
  }
];

export default function SuperAdminLabManagement() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedLab, setSelectedLab] = useState(null);

  const filteredLabs = labsData.filter(lab => {
    const matchesSearch = lab.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         lab.owner.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "All" || lab.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Active": return "bg-green-100 text-green-800";
      case "Suspended": return "bg-red-100 text-red-800";
      case "Inactive": return "bg-gray-100 text-gray-800";
      default: return "bg-blue-100 text-blue-800";
    }
  };

  const getPlanColor = (plan: string) => {
    switch (plan) {
      case "Premium": return "bg-[#FFD700] text-black";
      case "Standard": return "bg-[#008080] text-white";
      case "Basic": return "bg-gray-500 text-white";
      default: return "bg-blue-500 text-white";
    }
  };

  return (
    
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Lab Management</h1>
            <p className="text-gray-600">Manage all laboratories on the platform</p>
          </div>
          <Button className="bg-[#0A2463] hover:bg-[#0A2463]/90"
          onClick={() => navigate('/admin/signup')}
          >

            <Building className="h-4 w-4 mr-2" />
            Add New Lab
          </Button>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search labs by name or owner..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={statusFilter === "All" ? "default" : "outline"}
                  onClick={() => setStatusFilter("All")}
                >
                  All
                </Button>
                <Button
                  variant={statusFilter === "Active" ? "default" : "outline"}
                  onClick={() => setStatusFilter("Active")}
                >
                  Active
                </Button>
                <Button
                  variant={statusFilter === "Suspended" ? "default" : "outline"}
                  onClick={() => setStatusFilter("Suspended")}
                >
                  Suspended
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Labs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredLabs.map((lab) => (
            <Card key={lab.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-[#0A2463] flex items-center justify-center">
                      <Building className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{lab.name}</h3>
                      <p className="text-sm text-gray-600">{lab.owner}</p>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Lab
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Pause className="h-4 w-4 mr-2" />
                        Suspend Lab
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-red-600">
                        <Trash className="h-4 w-4 mr-2" />
                        Delete Lab
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <Badge className={getPlanColor(lab.plan)}>
                    {lab.plan}
                  </Badge>
                  <Badge className={getStatusColor(lab.status)}>
                    {lab.status}
                  </Badge>
                </div>

                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">{lab.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">{lab.userCount} users, {lab.patientsCount} patients</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">${lab.monthlyRevenue.toLocaleString()}/month</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">Expires: {lab.expiryDate}</span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    View Details
                  </Button>
                  <Button size="sm" className="flex-1 bg-[#008080] hover:bg-[#008080]/90">
                    Manage
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-[#0A2463]">{labsData.length}</p>
              <p className="text-sm text-gray-600">Total Labs</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-green-600">
                {labsData.filter(lab => lab.status === "Active").length}
              </p>
              <p className="text-sm text-gray-600">Active Labs</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-red-600">
                {labsData.filter(lab => lab.status === "Suspended").length}
              </p>
              <p className="text-sm text-gray-600">Suspended</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-[#FFD700]">
                ${labsData.reduce((sum, lab) => sum + lab.monthlyRevenue, 0).toLocaleString()}
              </p>
              <p className="text-sm text-gray-600">Total Revenue</p>
            </CardContent>
          </Card>
        </div>
      </div>
    
  );
}
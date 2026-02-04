import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Building, Users, Search, MoreVertical, Eye, Edit, Pause, Trash, DollarSign, Calendar, MapPin,
  Currency,
  PhoneIcon
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getAllLabs, getLabStats, updateLab, deleteLab, getLabBilling } from "@superadmin/api/labsAdminApi";
import { LabDetailsModal } from "@superadmin/components/LabDetailsModal";
import { LabManagementModal } from "@superadmin/components/LabManagementModal";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useLabFormat } from "@/hooks/useLabFormat";

export default function SuperAdminLabManagement() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [labs, setLabs] = useState<any[]>([]);
  const [selectedLab, setSelectedLab] = useState(null);
  const [selectedBilling, setSelectedBilling] = useState(null); // ✅ ADD THIS
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [billingLoading, setBillingLoading] = useState(false); // ✅ ADD THIS

  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isManagementModalOpen, setIsManagementModalOpen] = useState(false);

  const { formatCurrency } = useLabFormat();



  // Fetch labs
  const fetchLabs = async () => {
    try {
      setLoading(true);
      const labsData = await getAllLabs({
        search: searchTerm,
        status: statusFilter === "All" ? "" : statusFilter
      });

      // console.log("🔴 FRONTEND API RESPONSE:", labsData);

      const labsWithActualPlan = await Promise.all(
        labsData.map(async (lab) => {
          try {
            const billing = await getLabBilling(lab._id || lab.id);
            return {
              ...lab,
              actualPlan: billing?.plan || lab.plan,
              status: billing?.status || lab.status,
              expiry: billing?.nextBillingDate
            };
          } catch (error) {
            console.error("Failed to fetch plan for lab:", lab._id, error);
            return {
              ...lab,
              actualPlan: lab.plan // ✅ FALLBACK TO lab.plan
            };
          }
        })
      );

      setLabs(labsWithActualPlan);
    } catch (error) {
      console.log("🔴 ERROR IN fetchLabs:", error, error?.response?.data);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch labs",
      });
    } finally {
      setLoading(false);
    }
  };


  // Fetch stats
  const fetchStats = async () => {
    try {
      const statsData = await getLabStats();
      setStats(statsData);
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  // ✅ ADD: Fetch billing data for a lab
  const fetchBillingData = async (labId: string) => {
    try {
      setBillingLoading(true);
      const billingData = await getLabBilling(labId);
      setSelectedBilling(billingData);
    } catch (error) {
      console.error("Failed to fetch billing data:", error);
      setSelectedBilling(null);
    } finally {
      setBillingLoading(false);
    }
  };

  useEffect(() => {
    fetchLabs();
    fetchStats();
  }, [searchTerm, statusFilter]);

  // Modal handlers - UPDATED
  const handleViewDetails = async (lab: any) => {
    setSelectedLab(lab);
    setIsDetailsModalOpen(true);

    // ✅ Fetch billing data when opening details
    await fetchBillingData(lab._id || lab.id);
  };

  const handleManageLab = async (lab: any) => {
    try {
      // ✅ Complete billing data fetch karo
      const billingData = await getLabBilling(lab._id || lab.id);

      // ✅ Lab data billing response se lo (kyunki wo updated hai)
      const completeLabData = billingData?.lab || lab;

      // ✅ Billing fields add karo
      const labWithCompleteData = {
        ...completeLabData,
        nextBillingDate: billingData?.nextBillingDate,
        billingStatus: billingData?.status,
        plan: billingData?.plan || completeLabData.plan,
        monthlyRevenue: billingData?.monthlyRevenue || completeLabData.monthlyRevenue
      };

      //console.log("🔴 COMPLETE LAB DATA:", labWithCompleteData);
      setSelectedLab(labWithCompleteData);
      setIsManagementModalOpen(true);
    } catch (error) {
      console.error("Failed to fetch billing data:", error);
      setSelectedLab(lab);
      setIsManagementModalOpen(true);
    }
  };

  // Single function for all updates
  const handleLabUpdate = async (labId: string, updates: any) => {
    try {
      await updateLab(labId, updates);

      toast({
        title: "Success",
        description: "Lab updated successfully",
      });

      // Refresh data
      fetchLabs();
      fetchStats();

    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update lab",
      });
      throw error;
    }
  };

  const handleDeleteLab = async (labId: string) => {
    if (!confirm("Are you sure you want to delete this lab?")) return;

    try {
      setActionLoading(`delete-${labId}`);
      await deleteLab(labId);
      toast({
        title: "Success",
        description: "Lab deleted successfully",
      });
      fetchLabs();
      fetchStats();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete lab",
      });
    } finally {
      setActionLoading(null);
    }
  };

  // ✅ ADD: Close modal handler
  const handleCloseDetailsModal = () => {
    setIsDetailsModalOpen(false);
    setSelectedLab(null);
    setSelectedBilling(null);
  };

  // Helpers
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active":
      case "paid": return "bg-green-100 text-green-800";
      case "suspended":
      case "overdue": return "bg-red-100 text-red-800";
      case "pending": return "bg-gray-100 text-gray-800";
      case "expired trial": return "bg-red-100 text-red-800";
      case "trial": return "bg-blue-100 text-blue-800";
      default: return "bg-blue-100 text-blue-800";
    }
  };


  const getPlanColor = (plan: string) => {
    switch (plan?.toLowerCase()) {
      case "premium": return "bg-[#FFD700] text-black";
      case "enterprise": return "bg-purple-500 text-white";
      case "standard": return "bg-[#008080] text-white";
      case "basic": return "bg-gray-500 text-white";
      case "trial": return "bg-blue-500 text-white";
      default: return "bg-slate-500 text-white";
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
        <Button
          className="bg-[#0A2463] hover:bg-[#0A2463]/90"
          onClick={() => navigate('/labflow_admin/create-lab')}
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
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-10"
                  disabled={loading}
                />
              </div>
            </div>
            <div className="flex gap-2">
              {["All", "Active", "Suspended"].map((status) => (
                <Button
                  key={status}
                  variant={statusFilter === status ? "default" : "outline"}
                  onClick={() => setStatusFilter(status)}
                  disabled={loading}
                >
                  {status}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-[#0A2463]">
              {stats.totalLabs ?? 0}
            </p>
            <p className="text-sm text-gray-600">Total Labs</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">
              {stats.activeLabs ?? 0}
            </p>
            <p className="text-sm text-gray-600">Active Labs</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-600">
              {stats.suspendedLabs ?? 0}
            </p>
            <p className="text-sm text-gray-600">Suspended</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-[#FFD700]">
              ${stats.totalRevenue?.toLocaleString() ?? "0"}
            </p>
            <p className="text-sm text-gray-600">Total Revenue</p>
          </CardContent>
        </Card>
      </div>

      {/* Labs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-3 text-center text-gray-500 py-10">Loading...</div>
        ) : labs.length === 0 ? (
          <div className="col-span-3 text-center text-gray-500 py-10">No labs found.</div>
        ) : (
          labs.map((lab) => (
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
                      <div className="flex items-center gap-1 text-muted-foreground text-sm mt-1">
                        <PhoneIcon className="w-4 h-4" />
                        {lab.phone || lab.contact || "N/A"}
                      </div>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleViewDetails(lab)}>
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleManageLab(lab)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Lab
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Pause className="h-4 w-4 mr-2" />
                        Suspend Lab
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => handleDeleteLab(lab._id || lab.id)}
                      >
                        <Trash className="h-4 w-4 mr-2" />
                        Delete Lab
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <Badge className={getPlanColor(lab.actualPlan || lab.plan)}>
                    {lab.actualPlan || lab.plan}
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
                    <Currency className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">
                      {formatCurrency(lab.monthlyRevenue || 0)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">
                      <span className="text-gray-600">
                        Expires: {lab.expiry 
                          ? new Date(lab.expiry).toLocaleDateString('en-GB')
                          : "N/A"
                        }
                      </span>
                    </span>

                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => handleViewDetails(lab)}
                  >
                    View Details
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1 bg-[#008080] hover:bg-[#008080]/90"
                    onClick={() => handleManageLab(lab)}
                  >
                    Manage
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Modals - UPDATED */}
      <LabDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={handleCloseDetailsModal}
        lab={selectedLab}
        billing={selectedBilling}
        loading={billingLoading}
      />

      <LabManagementModal
        isOpen={isManagementModalOpen}
        onClose={() => setIsManagementModalOpen(false)}
        lab={selectedLab}
        onUpdate={handleLabUpdate}
      />
    </div>
  );
}
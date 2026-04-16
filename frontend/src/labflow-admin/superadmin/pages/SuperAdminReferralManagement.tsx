import { useEffect, useState, useCallback } from "react";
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
  Link2,
  X,
  Building2,
  Calendar,
  CheckCircle,
  Clock,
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
import { useToast } from "@/components/ui/use-toast";
import {
  getPartners,
  createPartner,
  updatePartner,
  getReferralStats,
  getPartnerCommissions,
  markCommissionPaid,
  assignLabToPartner,
  getPartnerLabs,
} from "../api/referralApi";
import { getAllLabs } from "../api/labsAdminApi";

export default function SuperAdminReferralManagement() {
  const { toast } = useToast();

  // ─── Main state ──────────────────────────────────────
  const [searchTerm, setSearchTerm] = useState("");
  const [partners, setPartners] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);

  // ─── Add Partner dialog ──────────────────────────────
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [commissionMode, setCommissionMode] = useState<"preset" | "custom">("preset");
  const [newPartner, setNewPartner] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    commissionRate: "",
    notes: "",
  });

  // ─── Assign Lab dialog ──────────────────────────────
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [assignPartnerId, setAssignPartnerId] = useState<string | null>(null);
  const [assignLoading, setAssignLoading] = useState(false);
  const [labsList, setLabsList] = useState<{ id: string; name: string }[]>([]);
  const [labsLoading, setLabsLoading] = useState(false);
  const [assignCommissionMode, setAssignCommissionMode] = useState<"preset" | "custom">("preset");
  const [assignDurationMode, setAssignDurationMode] = useState<"preset" | "custom">("preset");
  const [assignForm, setAssignForm] = useState({
    labId: "",
    commissionRate: "",
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    durationMonths: "",
  });

  // ─── View Details dialog ─────────────────────────────
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [detailsPartner, setDetailsPartner] = useState<any>(null);
  const [partnerLabs, setPartnerLabs] = useState<any[]>([]);
  const [partnerCommissions, setPartnerCommissions] = useState<any[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // ─── Edit Partner dialog ─────────────────────────────
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editCommissionMode, setEditCommissionMode] = useState<"preset" | "custom">("preset");
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    commissionRate: "",
    notes: "",
    status: "",
  });
  const [editPartnerId, setEditPartnerId] = useState<string | null>(null);

  // ─── Data Fetching ───────────────────────────────────

  const fetchPartners = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getPartners({ search: searchTerm || undefined });
      setPartners(data);
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to fetch partners" });
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  const fetchStats = async () => {
    try {
      const data = await getReferralStats();
      setStats(data);
    } catch {
      console.error("Failed to fetch referral stats");
    }
  };

  useEffect(() => { fetchPartners(); }, [fetchPartners]);
  useEffect(() => { fetchStats(); }, []);

  // ─── Add Partner ─────────────────────────────────────

  const handleAddPartner = async () => {
    const rate = parseFloat(newPartner.commissionRate);
    if (!newPartner.name || !newPartner.email || !rate || rate <= 0 || rate > 100) {
      toast({ variant: "destructive", title: "Error", description: "Name, email, and a valid commission rate (1-100%) are required" });
      return;
    }

    try {
      setAddLoading(true);
      await createPartner({
        name: newPartner.name,
        email: newPartner.email,
        phone: newPartner.phone || undefined,
        company: newPartner.company || undefined,
        commissionRate: rate,
        notes: newPartner.notes || undefined,
      });
      toast({ title: "Success", description: "Partner added successfully" });
      setIsAddDialogOpen(false);
      setNewPartner({ name: "", email: "", phone: "", company: "", commissionRate: "", notes: "" });
      setCommissionMode("preset");
      fetchPartners();
      fetchStats();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error?.response?.data?.message || "Failed to add partner",
      });
    } finally {
      setAddLoading(false);
    }
  };

  // ─── Assign Lab ──────────────────────────────────────

  const openAssignDialog = async (partnerId: string) => {
    setAssignPartnerId(partnerId);
    setAssignForm({
      labId: "",
      commissionRate: "",
      startDate: new Date().toISOString().split("T")[0],
      endDate: "",
      durationMonths: "",
    });
    setAssignCommissionMode("preset");
    setAssignDurationMode("preset");
    setIsAssignDialogOpen(true);

    // Load labs list
    try {
      setLabsLoading(true);
      const res = await getAllLabs({ limit: 500 });
      setLabsList(res.data.map((l: any) => ({ id: l.id, name: l.name })));
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to load labs" });
    } finally {
      setLabsLoading(false);
    }
  };

  const calculateEndDate = (startDate: string, months: string): string => {
    if (!startDate || !months) return "";
    const d = new Date(startDate);
    d.setMonth(d.getMonth() + parseInt(months, 10));
    return d.toISOString().split("T")[0];
  };

  const handleAssignLab = async () => {
    const rate = parseFloat(assignForm.commissionRate);
    if (!assignPartnerId || !assignForm.labId || !rate || rate <= 0 || rate > 100 || !assignForm.startDate) {
      toast({ variant: "destructive", title: "Error", description: "Lab, commission rate, and start date are required" });
      return;
    }

    // Calculate endDate from duration if using preset
    let endDate = assignForm.endDate;
    if (assignDurationMode === "preset" && assignForm.durationMonths) {
      endDate = calculateEndDate(assignForm.startDate, assignForm.durationMonths);
    }

    try {
      setAssignLoading(true);
      await assignLabToPartner(assignPartnerId, {
        labId: assignForm.labId,
        commissionRate: rate,
        startDate: assignForm.startDate,
        endDate: endDate || undefined,
      });
      toast({ title: "Success", description: "Lab assigned to partner" });
      setIsAssignDialogOpen(false);
      fetchPartners();
      fetchStats();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error?.response?.data?.message || "Failed to assign lab",
      });
    } finally {
      setAssignLoading(false);
    }
  };

  // ─── View Details ────────────────────────────────────

  const openDetails = async (partner: any) => {
    setDetailsPartner(partner);
    setIsDetailsDialogOpen(true);
    setDetailsLoading(true);

    try {
      const [labs, commissions] = await Promise.all([
        getPartnerLabs(partner._id),
        getPartnerCommissions(partner._id),
      ]);
      setPartnerLabs(labs);
      setPartnerCommissions(commissions);
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to load partner details" });
    } finally {
      setDetailsLoading(false);
    }
  };

  // ─── Edit Partner ────────────────────────────────────

  const openEditDialog = (partner: any) => {
    setEditPartnerId(partner._id);
    setEditForm({
      name: partner.name,
      email: partner.email,
      phone: partner.phone || "",
      company: partner.company || "",
      commissionRate: String(partner.commissionRate),
      notes: partner.notes || "",
      status: partner.status,
    });
    const presets = ["5", "10", "12", "15", "20", "25", "30"];
    setEditCommissionMode(presets.includes(String(partner.commissionRate)) ? "preset" : "custom");
    setIsEditDialogOpen(true);
  };

  const handleEditPartner = async () => {
    if (!editPartnerId) return;
    const rate = parseFloat(editForm.commissionRate);
    if (!editForm.name || !editForm.email || !rate || rate <= 0 || rate > 100) {
      toast({ variant: "destructive", title: "Error", description: "Name, email, and valid commission rate required" });
      return;
    }

    try {
      setEditLoading(true);
      await updatePartner(editPartnerId, {
        name: editForm.name,
        email: editForm.email,
        phone: editForm.phone || undefined,
        company: editForm.company || undefined,
        commissionRate: rate,
        notes: editForm.notes || undefined,
        status: editForm.status,
      });
      toast({ title: "Success", description: "Partner updated" });
      setIsEditDialogOpen(false);
      fetchPartners();
      fetchStats();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error?.response?.data?.message || "Failed to update partner",
      });
    } finally {
      setEditLoading(false);
    }
  };

  // ─── Pay Commission ──────────────────────────────────

  const handlePayCommission = async (partner: any) => {
    try {
      const commissions = await getPartnerCommissions(partner._id, "Pending");
      if (!commissions || commissions.length === 0) {
        toast({ title: "Info", description: "No pending commissions for this partner" });
        return;
      }

      for (const c of commissions) {
        await markCommissionPaid(c._id);
      }

      toast({ title: "Success", description: `${commissions.length} commission(s) marked as paid` });
      fetchPartners();
      fetchStats();

      // Refresh details if open
      if (detailsPartner?._id === partner._id) {
        const updated = await getPartnerCommissions(partner._id);
        setPartnerCommissions(updated);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error?.response?.data?.message || "Failed to pay commission",
      });
    }
  };

  // ─── Helpers ─────────────────────────────────────────

  const formatRelativeTime = (dateStr: string | null) => {
    if (!dateStr) return "No activity";
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
  };

  const formatDate = (d: string | null) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  };

  // ─── Commission Rate Picker (reusable) ───────────────

  const CommissionRatePicker = ({
    mode,
    setMode,
    value,
    onChange,
  }: {
    mode: "preset" | "custom";
    setMode: (m: "preset" | "custom") => void;
    value: string;
    onChange: (v: string) => void;
  }) => (
    <div>
      <Label>Commission Rate (%)</Label>
      <div className="flex gap-2 mt-1 mb-2">
        <Button
          type="button"
          size="sm"
          variant={mode === "preset" ? "default" : "outline"}
          onClick={() => setMode("preset")}
          className={mode === "preset" ? "bg-[#0A2463] text-white" : ""}
        >
          Preset
        </Button>
        <Button
          type="button"
          size="sm"
          variant={mode === "custom" ? "default" : "outline"}
          onClick={() => { setMode("custom"); onChange(""); }}
          className={mode === "custom" ? "bg-[#0A2463] text-white" : ""}
        >
          Custom
        </Button>
      </div>
      {mode === "preset" ? (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger>
            <SelectValue placeholder="Select rate" />
          </SelectTrigger>
          <SelectContent>
            {["5", "10", "12", "15", "20", "25", "30"].map((r) => (
              <SelectItem key={r} value={r}>{r}%</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Input
          type="number"
          min="0.5"
          max="100"
          step="0.5"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter custom % (e.g. 17.5)"
        />
      )}
    </div>
  );

  // ─── Render ──────────────────────────────────────────

  return (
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
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Referral Partner</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Full Name</Label>
                <Input
                  value={newPartner.name}
                  onChange={(e) => setNewPartner({ ...newPartner, name: e.target.value })}
                  placeholder="Enter partner's name"
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={newPartner.email}
                  onChange={(e) => setNewPartner({ ...newPartner, email: e.target.value })}
                  placeholder="partner@example.com"
                />
              </div>
              <div>
                <Label>Phone Number</Label>
                <Input
                  value={newPartner.phone}
                  onChange={(e) => setNewPartner({ ...newPartner, phone: e.target.value })}
                  placeholder="+92-300-1234567"
                />
              </div>
              <div>
                <Label>Company</Label>
                <Input
                  value={newPartner.company}
                  onChange={(e) => setNewPartner({ ...newPartner, company: e.target.value })}
                  placeholder="Company name"
                />
              </div>

              <CommissionRatePicker
                mode={commissionMode}
                setMode={setCommissionMode}
                value={newPartner.commissionRate}
                onChange={(v) => setNewPartner({ ...newPartner, commissionRate: v })}
              />

              <div>
                <Label>Notes (Optional)</Label>
                <Textarea
                  value={newPartner.notes}
                  onChange={(e) => setNewPartner({ ...newPartner, notes: e.target.value })}
                  placeholder="Any additional notes about this partner"
                  rows={3}
                />
              </div>
              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={handleAddPartner} disabled={addLoading} className="flex-1 bg-[#0A2463]">
                  {addLoading ? "Adding..." : "Add Partner"}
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
                <p className="text-3xl font-bold text-gray-900">{stats.activePartners ?? 0}</p>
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
                <p className="text-3xl font-bold text-gray-900">{stats.totalReferrals ?? 0}</p>
                <p className="text-sm text-green-600">{stats.successfulReferrals ?? 0} successful</p>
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
                <p className="text-3xl font-bold text-gray-900">Rs {(stats.paidCommission ?? 0).toLocaleString()}</p>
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
                <p className="text-3xl font-bold text-gray-900">Rs {(stats.pendingCommission ?? 0).toLocaleString()}</p>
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
              disabled={loading}
            />
          </div>
        </CardContent>
      </Card>

      {/* Partners List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {loading ? (
          <div className="col-span-2 text-center text-gray-500 py-10">Loading...</div>
        ) : partners.length === 0 ? (
          <div className="col-span-2 text-center text-gray-500 py-10">
            No partners found. Add your first referral partner.
          </div>
        ) : (
          partners.map((partner) => (
            <Card key={partner._id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-semibold text-lg">{partner.name}</h3>
                    <p className="text-sm text-gray-600">{partner.company || "No company"}</p>
                  </div>
                  <Badge className={partner.status === "Active" ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"}>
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
                    <span className="text-gray-600">{partner.phone || "N/A"}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <p className="text-lg font-bold text-[#0A2463]">{partner.commissionRate}%</p>
                    <p className="text-xs text-gray-600">Default Rate</p>
                  </div>
                  <div className="text-center">
                    <p className="text-lg font-bold text-[#008080]">
                      {partner.successfulReferrals}/{partner.totalReferrals}
                    </p>
                    <p className="text-xs text-gray-600">Success Rate</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Total Commission:</span>
                    <span className="font-medium">Rs {(partner.totalCommission || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Pending:</span>
                    <span className="font-medium text-[#FFD700]">Rs {(partner.pendingCommission || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Last Activity:</span>
                    <span className="text-sm">{formatRelativeTime(partner.lastActivityAt)}</span>
                  </div>
                </div>

                <div className="flex gap-2 pt-2 flex-wrap">
                  <Button variant="outline" size="sm" onClick={() => openDetails(partner)}>
                    <Eye className="h-4 w-4 mr-1" />
                    Details
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openEditDialog(partner)}>
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-[#0A2463] border-[#0A2463]"
                    onClick={() => openAssignDialog(partner._id)}
                  >
                    <Link2 className="h-4 w-4 mr-1" />
                    Assign Lab
                  </Button>
                  <Button
                    size="sm"
                    className="bg-[#FFD700] hover:bg-[#FFD700]/90 text-black"
                    onClick={() => handlePayCommission(partner)}
                    disabled={!partner.pendingCommission}
                  >
                    Pay Commission
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* ──────────── Assign Lab Dialog ──────────── */}
      <Dialog open={isAssignDialogOpen} onOpenChange={setIsAssignDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Assign Lab to Partner</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Lab Selection */}
            <div>
              <Label>Select Lab</Label>
              {labsLoading ? (
                <p className="text-sm text-gray-500 py-2">Loading labs...</p>
              ) : (
                <Select value={assignForm.labId} onValueChange={(v) => setAssignForm({ ...assignForm, labId: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a lab" />
                  </SelectTrigger>
                  <SelectContent>
                    {labsList.map((lab) => (
                      <SelectItem key={lab.id} value={lab.id}>{lab.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Commission Rate (with custom option) */}
            <CommissionRatePicker
              mode={assignCommissionMode}
              setMode={setAssignCommissionMode}
              value={assignForm.commissionRate}
              onChange={(v) => setAssignForm({ ...assignForm, commissionRate: v })}
            />

            {/* Start Date */}
            <div>
              <Label>Start Date</Label>
              <Input
                type="date"
                value={assignForm.startDate}
                onChange={(e) => setAssignForm({ ...assignForm, startDate: e.target.value })}
              />
            </div>

            {/* Duration */}
            <div>
              <Label>Duration / End Date</Label>
              <div className="flex gap-2 mt-1 mb-2">
                <Button
                  type="button"
                  size="sm"
                  variant={assignDurationMode === "preset" ? "default" : "outline"}
                  onClick={() => setAssignDurationMode("preset")}
                  className={assignDurationMode === "preset" ? "bg-[#0A2463] text-white" : ""}
                >
                  Duration
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={assignDurationMode === "custom" ? "default" : "outline"}
                  onClick={() => { setAssignDurationMode("custom"); setAssignForm({ ...assignForm, durationMonths: "" }); }}
                  className={assignDurationMode === "custom" ? "bg-[#0A2463] text-white" : ""}
                >
                  Custom End Date
                </Button>
              </div>

              {assignDurationMode === "preset" ? (
                <Select
                  value={assignForm.durationMonths}
                  onValueChange={(v) => setAssignForm({
                    ...assignForm,
                    durationMonths: v,
                    endDate: calculateEndDate(assignForm.startDate, v),
                  })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3">3 Months</SelectItem>
                    <SelectItem value="6">6 Months</SelectItem>
                    <SelectItem value="12">12 Months (1 Year)</SelectItem>
                    <SelectItem value="24">24 Months (2 Years)</SelectItem>
                    <SelectItem value="36">36 Months (3 Years)</SelectItem>
                    <SelectItem value="0">Indefinite (No End Date)</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  type="date"
                  value={assignForm.endDate}
                  onChange={(e) => setAssignForm({ ...assignForm, endDate: e.target.value })}
                  min={assignForm.startDate}
                />
              )}

              {/* Calculated end date preview */}
              {assignDurationMode === "preset" && assignForm.durationMonths && assignForm.durationMonths !== "0" && (
                <p className="text-xs text-gray-500 mt-1">
                  End date: {formatDate(calculateEndDate(assignForm.startDate, assignForm.durationMonths))}
                </p>
              )}
              {assignDurationMode === "preset" && assignForm.durationMonths === "0" && (
                <p className="text-xs text-gray-500 mt-1">No end date — runs until manually stopped</p>
              )}
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setIsAssignDialogOpen(false)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleAssignLab} disabled={assignLoading} className="flex-1 bg-[#0A2463]">
                {assignLoading ? "Assigning..." : "Assign Lab"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ──────────── View Details Dialog ──────────── */}
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Handshake className="h-5 w-5" />
              {detailsPartner?.name}
              <Badge className={detailsPartner?.status === "Active" ? "bg-green-100 text-green-800 ml-2" : "bg-gray-100 text-gray-800 ml-2"}>
                {detailsPartner?.status}
              </Badge>
            </DialogTitle>
          </DialogHeader>

          {detailsLoading ? (
            <div className="text-center py-10 text-gray-500">Loading details...</div>
          ) : (
            <div className="space-y-6">
              {/* Partner Info */}
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <span>{detailsPartner?.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-gray-400" />
                  <span>{detailsPartner?.phone || "N/A"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-gray-400" />
                  <span>{detailsPartner?.company || "No company"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-600">Default Rate: <strong>{detailsPartner?.commissionRate}%</strong></span>
                </div>
              </div>

              {/* Commission Summary */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 bg-green-50 rounded-lg text-center">
                  <p className="text-lg font-bold text-green-700">Rs {(detailsPartner?.paidCommission || 0).toLocaleString()}</p>
                  <p className="text-xs text-gray-600">Paid</p>
                </div>
                <div className="p-3 bg-yellow-50 rounded-lg text-center">
                  <p className="text-lg font-bold text-yellow-700">Rs {(detailsPartner?.pendingCommission || 0).toLocaleString()}</p>
                  <p className="text-xs text-gray-600">Pending</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg text-center">
                  <p className="text-lg font-bold text-blue-700">Rs {(detailsPartner?.totalCommission || 0).toLocaleString()}</p>
                  <p className="text-xs text-gray-600">Total</p>
                </div>
              </div>

              {/* Assigned Labs */}
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Link2 className="h-4 w-4" />
                  Assigned Labs ({partnerLabs.length})
                </h4>
                {partnerLabs.length === 0 ? (
                  <p className="text-sm text-gray-500">No labs assigned yet. Use "Assign Lab" button to link a lab.</p>
                ) : (
                  <div className="space-y-2">
                    {partnerLabs.map((lab: any) => (
                      <div key={lab._id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="font-medium">{lab.labName}</p>
                          <p className="text-xs text-gray-500">
                            {lab.commissionRate}% &middot; {formatDate(lab.startDate)} → {lab.endDate ? formatDate(lab.endDate) : "Ongoing"}
                          </p>
                        </div>
                        <Badge className={lab.status === "Active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                          {lab.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Commission Records */}
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <DollarSign className="h-4 w-4" />
                  Commission History ({partnerCommissions.length})
                </h4>
                {partnerCommissions.length === 0 ? (
                  <p className="text-sm text-gray-500">No commission records yet. Run commission calculation first.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left p-2">Period</th>
                          <th className="text-left p-2">Billing</th>
                          <th className="text-left p-2">Rate</th>
                          <th className="text-left p-2">Commission</th>
                          <th className="text-left p-2">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {partnerCommissions.map((c: any) => (
                          <tr key={c._id} className="border-b hover:bg-gray-50">
                            <td className="p-2 font-medium">{c.period}</td>
                            <td className="p-2">Rs {(c.billingAmount || 0).toLocaleString()}</td>
                            <td className="p-2">{c.commissionRate}%</td>
                            <td className="p-2 font-medium">Rs {(c.commissionAmount || 0).toLocaleString()}</td>
                            <td className="p-2">
                              {c.status === "Paid" ? (
                                <Badge className="bg-green-100 text-green-800">
                                  <CheckCircle className="h-3 w-3 mr-1" /> Paid
                                </Badge>
                              ) : (
                                <Badge className="bg-yellow-100 text-yellow-800">
                                  <Clock className="h-3 w-3 mr-1" /> Pending
                                </Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ──────────── Edit Partner Dialog ──────────── */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Partner</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Full Name</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              />
            </div>
            <div>
              <Label>Phone</Label>
              <Input
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
              />
            </div>
            <div>
              <Label>Company</Label>
              <Input
                value={editForm.company}
                onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
              />
            </div>

            <CommissionRatePicker
              mode={editCommissionMode}
              setMode={setEditCommissionMode}
              value={editForm.commissionRate}
              onChange={(v) => setEditForm({ ...editForm, commissionRate: v })}
            />

            <div>
              <Label>Status</Label>
              <Select value={editForm.status} onValueChange={(v) => setEditForm({ ...editForm, status: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Notes</Label>
              <Textarea
                value={editForm.notes}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                rows={3}
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleEditPartner} disabled={editLoading} className="flex-1 bg-[#0A2463]">
                {editLoading ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

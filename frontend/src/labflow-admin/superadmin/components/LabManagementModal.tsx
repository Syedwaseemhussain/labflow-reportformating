
import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import {
    Settings, Users, CreditCard, Shield, AlertTriangle,
    Calendar, Clock, DollarSign, Activity, Bell, Key,
    Currency,
    CurrencyIcon
} from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { getLabBilling, getLabWithUsers, updateLabStatus } from "../api/labsAdminApi";
import { InvoiceGenerationForm } from "@/labflow-admin/labflow-invoices/components/InvoiceGenerationForm";
import { generateInvoice } from "../api/labsAdminApi";
import BillingHistoryModal from "@/labflow-admin/labflow-invoices/components/LabPaymentHistory";

interface LabManagementModalProps {
    isOpen: boolean;
    onClose: () => void;
    lab: any;
    onUpdate: (labId: string, updates: any) => Promise<void>;
}

export function LabManagementModal({ isOpen, onClose, lab, onUpdate }: LabManagementModalProps) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [billingLoading, setBillingLoading] = useState(false);
    const [billingData, setBillingData] = useState<any>(null);

    const [invoiceFormOpen, setInvoiceFormOpen] = useState(false);
    const [selectedLabForInvoice, setSelectedLabForInvoice] = useState(null);

    const [billingHistoryOpen, setBillingHistoryOpen] = useState(false);


    const [statusLoading, setStatusLoading] = useState(false);
    const [formData, setFormData] = useState({
        labStatus: lab?.labStatus || lab?.status || "Active",
        statusReason: "",
        status: lab?.billingStatus || lab?.status,
        plan: lab?.plan,
        expiryDate: "",
        monthlyLimit: lab?.monthlyLimit || 1000,
        billingCycle: lab?.billingCycle || "Monthly",
        features: {
            advancedReports: lab?.features?.advancedReports || false,
            multiLocation: lab?.features?.multiLocation || false,
            apiAccess: lab?.features?.apiAccess || false,
            customBranding: lab?.features?.customBranding || false,
        }
    });
    const [labUsers, setLabUsers] = useState([]);

    // ✅ FIXED: Fetch billing data when lab changes
    useEffect(() => {
        if (!lab?._id) return;

        const fetchBillingData = async () => {
            try {
                setBillingLoading(true);
                const billing = await getLabBilling(lab._id);
                setBillingData(billing);

                // ✅ Set expiryDate from billing data
                if (billing?.nextBillingDate) {
                    setFormData(prev => ({
                        ...prev,
                        expiryDate: new Date(billing.nextBillingDate.$date || billing.nextBillingDate)
                            .toISOString().split('T')[0],
                        billingCycle: billing.billingCycle || "Monthly"
                    }));
                }
            } catch (error) {
                console.error("Failed to fetch billing data:", error);
            } finally {
                setBillingLoading(false);
            }
        };

        fetchBillingData();
    }, [lab]);

    // ✅ FIXED: Main useEffect for lab data
    useEffect(() => {
        if (!lab || !lab._id) {
            setLabUsers([]);
            return;
        }

        setFormData(prev => ({
            ...prev,
            labStatus: lab?.labStatus || lab?.status || "Active",
            statusReason: "",
            status: lab?.billingStatus || lab?.status || "Active",
            plan: lab?.plan || "Basic",
            monthlyLimit: lab?.monthlyLimit || 1000,
            billingCycle: lab?.billingCycle || "Monthly",
            features: {
                advancedReports: lab?.features?.advancedReports || false,
                multiLocation: lab?.features?.multiLocation || false,
                apiAccess: lab?.features?.apiAccess || false,
                customBranding: lab?.features?.customBranding || false,
            }
        }));

        // 🔥 Fetch lab users
        getLabWithUsers(lab._id)
            .then((data) => {
                setLabUsers(data.labUsers || []);
            })
            .catch((err) => console.error("Failed to load lab users:", err));
    }, [lab]);

    // **lab change hone par update**
    const handleUpdate = async () => {
        try {
            setLoading(true);
            await onUpdate(lab._id, {
                status: formData.status,
                plan: formData.plan,
                nextBillingDate: formData.expiryDate,
                billingCycle: formData.billingCycle,
            });
            toast({
                title: "Success",
                description: "Status, Plan & Expiry updated successfully",
            });
        } catch (error) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "Failed to update status/plan/expiry",
            });
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case "Active": return "bg-green-100 text-green-800";
            case "Suspended": return "bg-red-100 text-red-800";
            case "Inactive": return "bg-gray-100 text-gray-800";
            case "SubscriptionExpired": return "bg-orange-100 text-orange-800";
            default: return "bg-blue-100 text-blue-800";
        }
    };

    const handleInvoiceClick = () => {
        if (!lab) {
            toast({
                variant: "destructive",
                title: "Error",
                description: "No lab selected"
            });
            return;
        }
        setSelectedLabForInvoice(lab);
        setInvoiceFormOpen(true);
    };

    //console.log(lab.expiryDate);


    if (!lab) return null;

    return (
        <>
            {/* Lab Management Modal */}
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-lg bg-[#008080] flex items-center justify-center">
                                    <Settings className="h-6 w-6 text-white" />
                                </div>
                                <div>
                                    <DialogTitle className="text-2xl">Manage {lab.name}</DialogTitle>
                                    <p className="text-muted-foreground">Advanced lab management controls</p>
                                </div>
                            </div>
                            <Badge className={getStatusColor(lab.labStatus || lab.status)}>{lab.labStatus || lab.status}</Badge>
                        </div>
                    </DialogHeader>

                    <Tabs defaultValue="status" className="mt-6">
                        <TabsList className="grid w-full grid-cols-5">
                            <TabsTrigger value="status">Status & Plan</TabsTrigger>
                            <TabsTrigger value="users">Users</TabsTrigger>
                            <TabsTrigger value="billing">Billing</TabsTrigger>
                            <TabsTrigger value="features">Features</TabsTrigger>
                            <TabsTrigger value="security">Security</TabsTrigger>
                        </TabsList>

                        {/* Status & Plan Management */}
                        <TabsContent value="status" className="space-y-4">
                            {/* Lab Operational Status */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Shield className="h-5 w-5" />
                                        Lab Operational Status
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Lab Status</Label>
                                            <Select
                                                value={formData.labStatus}
                                                onValueChange={(value) => setFormData({ ...formData, labStatus: value })}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="Active">Active</SelectItem>
                                                    <SelectItem value="Suspended">Suspended</SelectItem>
                                                    <SelectItem value="Inactive">Inactive</SelectItem>
                                                    <SelectItem value="SubscriptionExpired">Subscription Expired</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Reason for Status Change <span className="text-red-500">*</span></Label>
                                            <Textarea
                                                placeholder="Enter reason for changing lab status..."
                                                value={formData.statusReason}
                                                onChange={(e) => setFormData({ ...formData, statusReason: e.target.value })}
                                                rows={2}
                                            />
                                        </div>
                                    </div>
                                    <Button
                                        onClick={async () => {
                                            if (!formData.statusReason.trim()) {
                                                toast({ variant: "destructive", title: "Error", description: "Reason is required to change lab status" });
                                                return;
                                            }
                                            if (formData.labStatus === (lab?.labStatus || lab?.status)) {
                                                toast({ variant: "destructive", title: "Error", description: "Status has not changed" });
                                                return;
                                            }
                                            try {
                                                setStatusLoading(true);
                                                await updateLabStatus(lab._id || lab.id, formData.labStatus, formData.statusReason);
                                                toast({ title: "Success", description: `Lab status updated to ${formData.labStatus}` });
                                                setFormData(prev => ({ ...prev, statusReason: "" }));
                                                // Trigger parent refresh
                                                await onUpdate(lab._id || lab.id, {});
                                            } catch (error: any) {
                                                toast({ variant: "destructive", title: "Error", description: error?.response?.data?.message || "Failed to update lab status" });
                                            } finally {
                                                setStatusLoading(false);
                                            }
                                        }}
                                        disabled={statusLoading || !formData.statusReason.trim()}
                                        className="bg-[#008080] hover:bg-[#008080]/90"
                                    >
                                        {statusLoading ? "Updating..." : "Update Lab Status"}
                                    </Button>
                                </CardContent>
                            </Card>

                            {/* Subscription Plan & Billing */}
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <CreditCard className="h-5 w-5" />
                                        Subscription Plan & Billing
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <Label>Subscription Plan</Label>
                                            <Select
                                                value={formData.plan}
                                                onValueChange={(value) => setFormData({ ...formData, plan: value })}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="Trial">Trial</SelectItem>
                                                    <SelectItem value="Basic">Basic</SelectItem>
                                                    <SelectItem value="Standard">Standard</SelectItem>
                                                    <SelectItem value="Premium">Premium</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-2">
                                            <Label>Billing Cycle</Label>
                                            <Select
                                                value={formData.billingCycle}
                                                onValueChange={(value) => setFormData({ ...formData, billingCycle: value })}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select billing cycle" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="Monthly">Monthly</SelectItem>
                                                    <SelectItem value="Quarterly">Quarterly</SelectItem>
                                                    <SelectItem value="Half-Yearly">Half-Yearly</SelectItem>
                                                    <SelectItem value="Annual">Annual</SelectItem>
                                                    <SelectItem value="Custom">Custom</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-2">
                                            <Label>Expiry Date</Label>
                                            <Input
                                                type="date"
                                                value={formData.expiryDate}
                                                onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <Button
                                        onClick={handleUpdate}
                                        disabled={loading}
                                        className="bg-[#008080] hover:bg-[#008080]/90"
                                    >
                                        Update Plan & Billing
                                    </Button>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* User Management */}
                        <TabsContent value="users" className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Users className="h-5 w-5" />
                                        User Management
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div className="text-center p-4 rounded-lg bg-blue-50">
                                            <p className="text-2xl font-bold text-blue-600">{lab.userCount}</p>
                                            <p className="text-sm text-muted-foreground">Active Users</p>

                                        </div>
                                        <div className="text-center p-4 rounded-lg bg-green-50">
                                            <p className="text-2xl font-bold text-green-600">{lab.patientsCount}</p>
                                            <p className="text-sm text-muted-foreground">Total Patients</p>
                                        </div>
                                        <div className="text-center p-4 rounded-lg bg-orange-50">
                                            <p className="text-2xl font-bold text-orange-600">
                                                {/* {console.log('testsThisMonth value:', lab.testsThisMonth)} */}
                                                {lab.testsThisMonth !== undefined && lab.testsThisMonth !== null
                                                    ? lab.testsThisMonth
                                                    : 0}
                                            </p>
                                            <p className="text-sm text-muted-foreground">Tests This Month</p>
                                        </div>
                                        <div className="text-center p-4 rounded-lg bg-purple-50">
                                            <p className="text-2xl font-bold text-purple-600">
                                                {/* Lab Monthly Revenue */}
                                                {lab.monthlyRevenue !== undefined && lab.monthlyRevenue !== null
                                                    ? `Rs ${lab.monthlyRevenue.toLocaleString()}`
                                                    : 'Rs 0'}
                                            </p>
                                            <p className="text-sm text-muted-foreground">Lab Monthly Revenue</p>
                                        </div>

                                    </div>

                                    <div className="space-y-2">
                                        <Label>Monthly User Limit</Label>
                                        <Input
                                            type="number"
                                            value={formData.monthlyLimit}
                                            onChange={(e) => setFormData({ ...formData, monthlyLimit: parseInt(e.target.value) })}
                                        />
                                    </div>
                                    <div className="mt-6 space-y-4">
                                        <h3 className="text-lg font-semibold">Users of this Lab</h3>

                                        {labUsers.length === 0 && (
                                            <p className="text-sm text-muted-foreground">No users found for this lab.</p>
                                        )}

                                        <div className="space-y-2">
                                            {labUsers.map((u: any) => (
                                                <div
                                                    key={u._id}
                                                    className="flex items-center justify-between p-3 rounded-md border bg-white shadow-sm hover:shadow transition-all"
                                                >
                                                    {/* Left side - User Info with Active Dot */}
                                                    <div className="flex flex-col leading-tight flex-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-medium text-sm">{u.name}</span>
                                                            {/* 🟢 Active Status Dot */}
                                                            <div className={`
                    w-2 h-2 rounded-full 
                    ${u.isActive ? 'bg-green-500 animate-pulse' : 'bg-gray-300'}
                  `} />
                                                        </div>


                                                        <span className="text-xs text-muted-foreground">{u.email}</span>

                                                        {u.mobile && (
                                                            <span className="text-xs text-muted-foreground">{u.mobile}</span>
                                                        )}

                                                        {/* Last Seen Info */}
                                                        {u.lastSeenAt && (
                                                            <span className="text-xs text-gray-400 mt-1">
                                                                Last active: {new Date(u.lastSeenAt).toLocaleString()}
                                                            </span>
                                                        )}
                                                    </div>
                                                    {/* Right side - Version & Role */}
                                                    <div className="flex items-center gap-3">
                                                        {/* Version Badge */}
                                                        {u.version && u.version !== 'Not tracked' ? (
                                                            <Badge variant="outline" className="bg-blue-50 text-blue-700">
                                                                v-{u.version}
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="outline" className="bg-gray-50 text-gray-400">
                                                                Not tracked
                                                            </Badge>
                                                        )}

                                                        {/* Role Badge */}
                                                        <Badge className="text-xs px-2 py-0.5">
                                                            {u.role?.name || "No Role"}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>



                                    <div className="flex gap-2">
                                        <Button variant="outline">View All Users</Button>
                                        <Button variant="outline">Export User Data</Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Billing Management */}
                        <TabsContent value="billing" className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <CreditCard className="h-5 w-5" />
                                        Billing & Revenue
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="text-center p-4 rounded-lg bg-green-50">
                                            <CurrencyIcon className="h-8 w-8 text-green-600 mx-auto mb-2" />
                                            <p className="text-2xl font-bold text-green-600">
                                                ${lab.monthlyRevenue?.toLocaleString() || "0"}
                                            </p>
                                            <p className="text-sm text-muted-foreground">Monthly Revenue</p>
                                        </div>
                                        <div className="text-center p-4 rounded-lg bg-blue-50">
                                            <Calendar className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                                            <p className="text-2xl font-bold text-blue-600">{lab.plan}</p>
                                            <p className="text-sm text-muted-foreground">Current Plan</p>
                                        </div>
                                        <div className="text-center p-4 rounded-lg bg-orange-50">
                                            <Clock className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                                            <p className="text-2xl font-bold text-orange-600"> {formData.expiryDate || "No date set"}</p>
                                            <p className="text-sm text-muted-foreground">Expires</p>
                                        </div>
                                    </div>

                                    <Separator />

                                    <div className="flex gap-2">
                                        <Button variant="outline" onClick={() => setBillingHistoryOpen(true)}>
                                            View Billing History
                                        </Button>

                                        <Button variant="outline" onClick={handleInvoiceClick}>
                                            Generate Invoice
                                        </Button>

                                        <Button variant="outline">Apply Discount</Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Features Management */}
                        <TabsContent value="features" className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Activity className="h-5 w-5" />
                                        Feature Management
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <Label className="text-base">Advanced Reports</Label>
                                                <p className="text-sm text-muted-foreground">Enable advanced reporting features</p>
                                            </div>
                                            <Switch
                                                checked={formData.features.advancedReports}
                                                onCheckedChange={(checked) =>
                                                    setFormData({
                                                        ...formData,
                                                        features: { ...formData.features, advancedReports: checked }
                                                    })
                                                }
                                            />
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <div>
                                                <Label className="text-base">Multi-Location Support</Label>
                                                <p className="text-sm text-muted-foreground">Allow multiple lab locations</p>
                                            </div>
                                            <Switch
                                                checked={formData.features.multiLocation}
                                                onCheckedChange={(checked) =>
                                                    setFormData({
                                                        ...formData,
                                                        features: { ...formData.features, multiLocation: checked }
                                                    })
                                                }
                                            />
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <div>
                                                <Label className="text-base">API Access</Label>
                                                <p className="text-sm text-muted-foreground">Enable API integration access</p>
                                            </div>
                                            <Switch
                                                checked={formData.features.apiAccess}
                                                onCheckedChange={(checked) =>
                                                    setFormData({
                                                        ...formData,
                                                        features: { ...formData.features, apiAccess: checked }
                                                    })
                                                }
                                            />
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <div>
                                                <Label className="text-base">Custom Branding</Label>
                                                <p className="text-sm text-muted-foreground">Allow custom logo and branding</p>
                                            </div>
                                            <Switch
                                                checked={formData.features.customBranding}
                                                onCheckedChange={(checked) =>
                                                    setFormData({
                                                        ...formData,
                                                        features: { ...formData.features, customBranding: checked }
                                                    })
                                                }
                                            />
                                        </div>
                                    </div>

                                    <Button
                                        onClick={handleUpdate}
                                        disabled={loading}
                                        className="bg-[#008080] hover:bg-[#008080]/90"
                                    >
                                        Update Features
                                    </Button>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Security Management */}
                        <TabsContent value="security" className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Key className="h-5 w-5" />
                                        Security & Access Control
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="p-4 rounded-lg bg-yellow-50 border border-yellow-200">
                                        <div className="flex items-center gap-2">
                                            <AlertTriangle className="h-5 w-5 text-yellow-600" />
                                            <p className="font-medium text-yellow-800">Security Actions</p>
                                        </div>
                                        <p className="text-sm text-yellow-700 mt-1">
                                            Use these actions carefully as they affect lab operations
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <Button variant="outline" className="justify-start">
                                            <Key className="h-4 w-4 mr-2" />
                                            Reset Admin Password
                                        </Button>
                                        <Button variant="outline" className="justify-start">
                                            <Bell className="h-4 w-4 mr-2" />
                                            Send Security Alert
                                        </Button>
                                        <Button variant="outline" className="justify-start">
                                            <Shield className="h-4 w-4 mr-2" />
                                            View Access Logs
                                        </Button>
                                        <Button variant="outline" className="justify-start text-red-600 hover:text-red-700">
                                            <AlertTriangle className="h-4 w-4 mr-2" />
                                            Suspend Account
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>

                    <div className="flex justify-end gap-2 mt-6">
                        <Button variant="outline" onClick={onClose}>
                            Close
                        </Button>
                        <Button className="bg-[#0A2463] hover:bg-[#0A2463]/90">
                            Save All Changes
                        </Button>
                    </div>
                </DialogContent>

            </Dialog >

            {/* ✅ Invoice Form - SEPARATE MODAL */}
            <InvoiceGenerationForm
                isOpen={invoiceFormOpen}
                onClose={() => setInvoiceFormOpen(false)}
                lab={selectedLabForInvoice}
                billingId={billingData?._id} // ✅ Use actual billing data
                onSuccess={() => {
                    // fetchLabs();
                    // Refresh billing data
                    if (lab?._id) {
                        getLabBilling(lab._id).then(setBillingData);
                    }
                }}
            />

            {/* ✅ Billing History */}
            <BillingHistoryModal
                isOpen={billingHistoryOpen}
                onClose={() => setBillingHistoryOpen(false)}
                lab={{
                    _id: lab._id,
                    name: lab.name,
                    contactNumber: lab.contactNumber,
                    plan: billingData?.plan || lab.plan,
                    planPrice: billingData?.planPrice || lab.planPrice,
                }}
            />

        </>
    );
}
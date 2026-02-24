import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
    Building, Users, MapPin, Calendar, DollarSign, Clock,
    Phone, Mail, Shield, Activity, CreditCard, TrendingUp,
    Star,
    Currency,
    Banknote,
} from "lucide-react";
import { useLabFormat } from "@/hooks/useLabFormat";

interface LabDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    lab: any;
    billing?: any; // ✅ Billing data from admin database
}

export function LabDetailsModal({ isOpen, onClose, lab, billing }: LabDetailsModalProps) {
    if (!lab) return null;
    const { formatCurrency } = useLabFormat();

    // ✅ Combine data from both sources
    const displayData = {
        // Lab data (from lab database)a
        ...lab,
        // Billing data (from admin database) - takes priority
        plan: billing?.plan || lab.plan || "Basic",
        status: billing?.status || lab.status || "Active",
        expiryDate: billing?.nextBillingDate || lab.expiryDate,
        monthlyRevenue: billing?.amount || lab.monthlyRevenue || 0,
        billingCycle: billing?.billingCycle,
        invoiceNumber: billing?.invoiceNumber,
        trialEndsAt: billing?.trialEndsAt,
    };

    //console.log(displayData);

    const getStatusColor = (status: string) => {
        switch (status?.toLowerCase()) {
            case "active":
            case "paid": return "bg-green-100 text-green-800";
            case "suspended":
            case "overdue": return "bg-red-100 text-red-800";
            case "inactive":
            case "pending": return "bg-gray-100 text-gray-800";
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
            default: return "bg-blue-500 text-white";
        }
    };

    const formatDate = (dateString: string | Date) => {
        if (!dateString) return "N/A";
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const isTrialActive = displayData.status?.toLowerCase() === 'trial' &&
        displayData.trialEndsAt &&
        new Date(displayData.trialEndsAt) > new Date();

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center">
                            <Building className="h-6 w-6 text-white" />
                        </div>
                        <div>
                            <DialogTitle className="text-2xl">{displayData.name}</DialogTitle>
                            <p className="text-muted-foreground flex items-center gap-2">
                                <span>{displayData.uniqueId}</span>
                                {isTrialActive && (
                                    <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                        Trial Active
                                    </Badge>
                                )}
                            </p>
                        </div>
                    </div>
                </DialogHeader>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
                    {/* Basic Info */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Building className="h-5 w-5" />
                                Basic Information
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Lab Name</label>
                                    <p className="text-lg ">{displayData.name}</p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Owner Name</label>
                                    <p className="text-lg ">{displayData.owner || "Not Provided"}</p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Short Code</label>
                                    <p className="text-lg ">{displayData.shortCode || "Not Provided"}</p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Contact #</label>
                                    <p className="text-lg ">
                                        {displayData.ownerPhone || displayData.contact || "Not provided"}
                                    </p>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-3">
                                <div className="flex items-start gap-2">
                                    <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">Address</label>
                                        <p>{displayData.address || "Not provided"}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Phone className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">Contact</label>
                                        <p>{displayData.contact || displayData.phone || "Not provided"}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">Email</label>
                                        <p>{displayData.email || "Not provided"}</p>
                                    </div>
                                </div>
                                {displayData.departments && displayData.departments.length > 0 && (
                                    <div className="flex items-start gap-2">
                                        <Activity className="h-4 w-4 text-muted-foreground mt-1" />
                                        <div>
                                            <label className="text-sm font-medium text-muted-foreground">Departments</label>
                                            <div className="flex gap-1 mt-1">
                                                {displayData.departments.map((dept: string) => (
                                                    <Badge key={dept} variant="outline" className="text-xs">
                                                        {dept}
                                                    </Badge>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Status & Plan Info */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Shield className="h-5 w-5" />
                                Subscription Details
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="text-center p-4 rounded-lg bg-muted/50">
                                <div className="space-y-3">
                                    {/* Plan */}
                                    <div className="flex items-center gap-2">
                                        <Star className="w-4 h-4 text-muted-foreground" />
                                        <span className="text-sm font-medium text-muted-foreground">Plan:</span>
                                        <Badge className={`${getPlanColor(displayData.plan)} text-sm px-3 py-1`}>
                                            {displayData.plan}
                                        </Badge>
                                    </div>

                                    <hr className="border-gray-200" />

                                    {/* Status */}
                                    <div className="flex items-center gap-2">
                                        <Shield className="w-4 h-4 text-muted-foreground" />
                                        <span className="text-sm font-medium text-muted-foreground">Status:</span>
                                        <Badge className={`${getStatusColor(displayData.status)} text-sm px-3 py-1`}>
                                            {displayData.status}
                                        </Badge>
                                    </div>
                                </div>

                                {displayData.billingCycle && (
                                    <p className="text-sm text-muted-foreground mt-2">
                                        Billing: {displayData.billingCycle}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">
                                            {displayData.status === 'Trial' ? 'Trial Ends' : 'Next Billing'}
                                        </label>
                                        <p className="font-medium">
                                            {formatDate(displayData.expiryDate)}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Clock className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">Created</label>
                                        <p className="font-medium">
                                            {formatDate(displayData.joinDate || displayData.createdAt)}
                                        </p>
                                    </div>
                                </div>
                                {displayData.invoiceNumber && (
                                    <div className="flex items-center gap-2">
                                        <CreditCard className="h-4 w-4 text-muted-foreground" />
                                        <div>
                                            <label className="text-sm font-medium text-muted-foreground">Invoice #</label>
                                            <p className="font-medium text-sm">{displayData.invoiceNumber}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Statistics */}
                    <Card className="lg:col-span-3">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Activity className="h-5 w-5" />
                                Statistics & Metrics
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="text-center p-4 rounded-lg bg-blue-50">
                                    <Users className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-blue-600">{displayData.userCount || 0}</p>
                                    <p className="text-sm text-muted-foreground">Active Users</p>
                                </div>
                                <div className="text-center p-4 rounded-lg bg-green-50">
                                    <Users className="h-8 w-8 text-green-600 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-green-600">{displayData.patientsCount || 0}</p>
                                    <p className="text-sm text-muted-foreground">Total Patients</p>
                                </div>
                                <div className="text-center p-4 rounded-lg bg-orange-50">
                                    <Banknote className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-orange-600">
                                        {formatCurrency(displayData.monthlyRevenue)}
                                    </p>
                                    <p className="text-sm text-muted-foreground">Monthly Revenue</p>
                                </div>
                                <div className="text-center p-4 rounded-lg bg-purple-50">
                                    <TrendingUp className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-purple-600">
                                        {displayData.testsThisMonth || 0}
                                    </p>
                                    <p className="text-sm text-muted-foreground">Tests This Month</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={onClose}>
                        Close
                    </Button>
                    <Button className="bg-[#008080] hover:bg-[#008080]/90">
                        View Lab Details
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
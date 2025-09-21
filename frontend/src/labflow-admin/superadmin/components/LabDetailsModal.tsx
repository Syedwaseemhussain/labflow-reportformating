import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
    Building, Users, MapPin, Calendar, DollarSign, Clock,
    Phone, Mail, Shield, Activity, CreditCard, TrendingUp, CurrencyIcon,
} from "lucide-react";
import { useLabFormat } from "@/hooks/useLabFormat";


interface LabDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    lab: any;
}

export function LabDetailsModal({ isOpen, onClose, lab }: LabDetailsModalProps) {
    if (!lab) return null;
    const { formatCurrency } = useLabFormat();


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
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center">
                            <Building className="h-6 w-6 text-white" />
                        </div>
                        <div>
                            <DialogTitle className="text-2xl">{lab.name}</DialogTitle>
                            <p className="text-muted-foreground">Lab Management Details</p>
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
                                    <p className="text-lg font-semibold">{lab.name}</p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Owner</label>
                                    <p className="text-lg font-semibold">{lab.owner}</p>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Plan</label>
                                    <Badge className={getPlanColor(lab.plan)}>{lab.plan}</Badge>
                                </div>
                                <div>
                                    <label className="text-sm font-medium text-muted-foreground">Status</label>
                                    <Badge className={getStatusColor(lab.status)}>{lab.status}</Badge>
                                </div>
                            </div>

                            <Separator />

                            <div className="space-y-3">
                                <div className="flex items-start gap-2">
                                    <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">Address</label>
                                        <p>{lab.address}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Phone className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">Contact</label>
                                        <p>{lab.phone || "Not provided"}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Mail className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">Email</label>
                                        <p>{lab.email || "Not provided"}</p>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Status & Plan Info */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Shield className="h-5 w-5" />
                                Status & Plan
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="text-center p-4 rounded-lg bg-muted/50">
                                <Badge className={getStatusColor(lab.status)} size="lg">
                                    {lab.status}
                                </Badge>
                                <Badge className={getPlanColor(lab.plan)} size="lg" className="ml-2">
                                    {lab.plan}
                                </Badge>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">Expires</label>
                                        <p className="font-medium">{lab.expiryDate}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Clock className="h-4 w-4 text-muted-foreground" />
                                    <div>
                                        <label className="text-sm font-medium text-muted-foreground">Created</label>
                                        <p className="font-medium">
                                            {lab.joinDate ? lab.joinDate.slice(0, 10) : (lab.createdAt ? lab.createdAt.slice(0, 10) : "N/A")}
                                        </p>
                                    </div>
                                </div>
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
                                    <p className="text-2xl font-bold text-blue-600">{lab.userCount}</p>
                                    <p className="text-sm text-muted-foreground">Active Users</p>
                                </div>
                                <div className="text-center p-4 rounded-lg bg-green-50">
                                    <Users className="h-8 w-8 text-green-600 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-green-600">{lab.patientsCount}</p>
                                    <p className="text-sm text-muted-foreground">Total Patients</p>
                                </div>
                                <div className="text-center p-4 rounded-lg bg-orange-50">
                                    <CurrencyIcon className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-orange-600">
                                        {formatCurrency(lab.monthlyRevenue || 0)}
                                    </p>
                                    <p className="text-sm text-muted-foreground">Monthly Revenue</p>
                                </div>
                                <div className="text-center p-4 rounded-lg bg-purple-50">
                                    <TrendingUp className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                                    <p className="text-2xl font-bold text-purple-600">
                                        {lab.testsThisMonth || "0"}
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
                        Edit Lab Details
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
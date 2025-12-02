// components/InvoiceGenerationForm.tsx
import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Calculator, Calendar, CreditCard, Percent } from "lucide-react";
import { generateInvoice } from "../api/billingapi";
import { toast } from "@/components/ui/use-toast";

const PLAN_PRICES: Record<string, number> = {
    Trial: 0,
    Basic: 2500,
    Standard: 5000,
    Premium: 10000,
    Enterprise: 25000
};

const BILLING_CYCLES: Record<string, number> = {
    Monthly: 1,
    Quarterly: 3,
    HalfYearly: 6,
    Yearly: 12
};

const CYCLE_DISCOUNT_DEFAULTS = {
    Monthly: 0,
    Quarterly: 0,
    HalfYearly: 5,
    Yearly: 10
};

interface InvoiceGenerationFormProps {
    isOpen: boolean;
    onClose: () => void;
    lab: any;
    billingId?: string; // ✅ Added billingId
    onSuccess?: () => void; // ✅ Success callback
}

export function InvoiceGenerationForm({
    isOpen,
    onClose,
    lab,
    billingId,
    onSuccess
}: InvoiceGenerationFormProps) {
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        plan: lab?.plan || "Basic",
        billingCycle: "Monthly",
        manualDiscountType: "percentage" as "percentage" | "fixed",
        manualDiscountValue: 0,
        cycleDiscountValue: 0,
        discountReason: "",
        nextBillingDate: ""
    });

    // Real-time calculations
    const basePrice = PLAN_PRICES[formData.plan] || 0;
    const cycleMultiplier = BILLING_CYCLES[formData.billingCycle] || 1;

    const manualDiscountAmount = formData.manualDiscountType === "percentage"
        ? (basePrice * formData.manualDiscountValue) / 100
        : formData.manualDiscountValue;

    const priceAfterManualDiscount = Math.max(basePrice - manualDiscountAmount, 0);

    const cycleDiscountPercent = (formData.billingCycle === "HalfYearly" || formData.billingCycle === "Yearly")
        ? formData.cycleDiscountValue
        : 0;

    const cycleDiscountAmount = (priceAfterManualDiscount * cycleDiscountPercent) / 100;
    const priceAfterAllDiscounts = Math.max(priceAfterManualDiscount - cycleDiscountAmount, 0);
    const finalAmount = priceAfterAllDiscounts * cycleMultiplier;

    // Auto-set next billing date
    useEffect(() => {
        const today = new Date();
        const nextDate = new Date(today);

        if (formData.billingCycle === "Monthly") {
            nextDate.setMonth(today.getMonth() + 1);
        } else if (formData.billingCycle === "Quarterly") {
            nextDate.setMonth(today.getMonth() + 3);
        } else if (formData.billingCycle === "HalfYearly") {
            nextDate.setMonth(today.getMonth() + 6);
        } else if (formData.billingCycle === "Yearly") {
            nextDate.setFullYear(today.getFullYear() + 1);
        }

        setFormData(prev => ({
            ...prev,
            nextBillingDate: nextDate.toISOString().split('T')[0],
            cycleDiscountValue: CYCLE_DISCOUNT_DEFAULTS[formData.billingCycle as keyof typeof CYCLE_DISCOUNT_DEFAULTS] || 0
        }));
    }, [formData.billingCycle]);

    const handleSubmit = async () => {
        if (!billingId) {
            toast({
                title: "Error",
                description: "Billing ID is required",
                variant: "destructive"
            });
            return;
        }

        try {
            setLoading(true);

            const invoiceData = {
                labId: String(lab._id || lab.id),
                billingId,
                plan: formData.plan,
                planPrice: basePrice,
                billingCycle: formData.billingCycle,
                amount: finalAmount,
                nextBillingDate: formData.nextBillingDate,
                manualDiscount: manualDiscountAmount > 0 ? {
                    type: formData.manualDiscountType,
                    value: manualDiscountAmount,
                    reason: formData.discountReason || "Manual discount"
                } : undefined,
                cycleDiscount: cycleDiscountAmount > 0 ? {
                    type: "percentage" as const, // ✅ fixed literal
                    value: cycleDiscountAmount,
                    reason: `${formData.billingCycle} subscription discount`
                } : undefined
            };

            const result = await generateInvoice(invoiceData);

            toast({
                title: "Invoice Generated Successfully",
                description: `Invoice ${result.invoice?.invoiceNumber ||
                    result.invoiceNumber ||
                    "created"
                    }`
            });

            onClose();
            onSuccess?.(); // ✅ Call success callback

        } catch (error: any) {
            console.error("Invoice generation failed:", error);
            toast({
                title: "Generation Failed",
                description: error.response?.data?.message || "Something went wrong",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl w-[95vw] mx-4 max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-lg sm:text-xl">
                        <CreditCard className="h-5 w-5" />
                        Generate Invoice for {lab?.name}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Plan Selection */}
                    <div className="space-y-2">
                        <Label>Subscription Plan</Label>
                        <Select
                            value={formData.plan}
                            onValueChange={(value) => setFormData({ ...formData, plan: value })}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Trial">Trial (Rs 0)</SelectItem>
                                <SelectItem value="Basic">Basic (Rs 2,500)</SelectItem>
                                <SelectItem value="Standard">Standard (Rs 5,000)</SelectItem>
                                <SelectItem value="Premium">Premium (Rs 10,000)</SelectItem>
                                <SelectItem value="Enterprise">Enterprise (Rs 25,000)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Billing Cycle */}
                    <div className="space-y-2">
                        <Label>Billing Cycle</Label>
                        <Select
                            value={formData.billingCycle}
                            onValueChange={(value) => setFormData({ ...formData, billingCycle: value })}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Monthly">Monthly</SelectItem>
                                <SelectItem value="Quarterly">Quarterly</SelectItem>
                                <SelectItem value="HalfYearly">Half Yearly</SelectItem>
                                <SelectItem value="Yearly">Yearly</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Discount Section */}
                    <div className="space-y-4">
                        <Label className="text-base">Discount Configuration</Label>

                        {/* Manual Discount (Always available) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-2">
                                <Label>Manual Discount Type</Label>
                                <Select
                                    value={formData.manualDiscountType}
                                    onValueChange={(value: "percentage" | "fixed") =>
                                        setFormData({ ...formData, manualDiscountType: value })
                                    }
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="percentage">Percentage (%)</SelectItem>
                                        <SelectItem value="fixed">Fixed Amount (Rs)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Manual Discount Value</Label>
                                <Input
                                    type="number"
                                    value={formData.manualDiscountValue}
                                    onChange={(e) => setFormData({ ...formData, manualDiscountValue: Number(e.target.value) })}
                                    min="0"
                                    max={formData.manualDiscountType === "percentage" ? 100 : undefined}
                                    className="w-full"
                                />
                            </div>
                        </div>

                        {/* Cycle Discount (Conditional - Only for HalfYearly & Yearly) */}
                        {(formData.billingCycle === "HalfYearly" || formData.billingCycle === "Yearly") && (
                            <div className="space-y-2 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                <Label className="flex items-center gap-2 text-blue-700 font-medium">
                                    <Percent className="h-4 w-4" />
                                    Cycle Discount ({formData.billingCycle})
                                </Label>
                                <div className="flex items-center gap-3">
                                    <Input
                                        type="number"
                                        value={formData.cycleDiscountValue}
                                        onChange={(e) => setFormData({ ...formData, cycleDiscountValue: Number(e.target.value) })}
                                        min="5"
                                        max="10"
                                        className="flex-1"
                                    />
                                    <span className="text-sm text-blue-600 font-medium">% (5-10%)</span>
                                </div>
                                <p className="text-xs text-blue-600">
                                    Discount for committing to {formData.billingCycle.toLowerCase()} billing
                                </p>
                            </div>
                        )}

                        {/* Discount Reason */}
                        <div className="space-y-2">
                            <Label>Discount Reason (Optional)</Label>
                            <Input
                                placeholder="Special offer, promotion, etc."
                                value={formData.discountReason}
                                onChange={(e) => setFormData({ ...formData, discountReason: e.target.value })}
                                className="w-full"
                            />
                        </div>
                    </div>

                    {/* Real-time Amount Calculation */}
                    <Card className="bg-gray-50 border">
                        <CardContent className="p-4">
                            <div className="flex items-center gap-2 mb-3">
                                <Calculator className="h-4 w-4 text-blue-600" />
                                <span className="font-medium">Amount Calculation</span>
                            </div>

                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span>Base Price ({formData.plan}):</span>
                                    <span>Rs {basePrice.toLocaleString()}</span>
                                </div>

                                {manualDiscountAmount > 0 && (
                                    <div className="flex justify-between text-red-600">
                                        <span>Manual Discount:</span>
                                        <span>- Rs {manualDiscountAmount.toLocaleString()}</span>
                                    </div>
                                )}

                                {cycleDiscountAmount > 0 && (
                                    <div className="flex justify-between text-purple-600">
                                        <span>Cycle Discount ({formData.cycleDiscountValue}%):</span>
                                        <span>- Rs {cycleDiscountAmount.toLocaleString()}</span>
                                    </div>
                                )}

                                {(manualDiscountAmount > 0 || cycleDiscountAmount > 0) && (
                                    <div className="flex justify-between">
                                        <span>Price After Discounts:</span>
                                        <span>Rs {priceAfterAllDiscounts.toLocaleString()}</span>
                                    </div>
                                )}

                                <div className="flex justify-between">
                                    <span>Billing Cycle ({formData.billingCycle}):</span>
                                    <span>× {cycleMultiplier}</span>
                                </div>

                                <div className="border-t pt-2 flex justify-between font-bold text-base">
                                    <span>Final Amount:</span>
                                    <span className="text-green-600">Rs {finalAmount.toLocaleString()}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Next Billing Date */}
                    <div className="space-y-2">
                        <Label className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            Next Billing Date
                        </Label>
                        <Input
                            type="date"
                            value={formData.nextBillingDate}
                            onChange={(e) => setFormData({ ...formData, nextBillingDate: e.target.value })}
                            className="w-full"
                        />
                        <p className="text-xs text-gray-500">
                            Auto-calculated based on billing cycle
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-4">
                        <Button variant="outline" onClick={onClose} className="flex-1">
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            disabled={loading}
                            className="flex-1 bg-[#0A2463] hover:bg-[#0A2463]/90"
                        >
                            {loading ? "Generating..." : "Generate Invoice"}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
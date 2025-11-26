import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardHeader, CardContent, CardFooter, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { createLab } from "../api/labsAdminApi";

const PLAN_PRICES = {
    Trial: 0,
    Basic: 2500,
    Standard: 5000,
    Premium: 10000,
};

const PLANS = ["Trial", "Basic", "Standard", "Premium"];
const BILLING_CYCLES = ["Monthly", "Quarterly", "Yearly"];
const STATUSES = ["Trial", "Active", "Suspended"];
const DEPARTMENTS = ["Pathology", "Radiology"];

export default function CreateLabForm() {
    const navigate = useNavigate();
    const { toast } = useToast();

    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        mobile: "",
        password: "",
        labName: "",
        departments: [],
        plan: "Trial",
        billingCycle: "",
        status: "Trial",
        trialEndsAt: "",
        discountType: "percentage",
        discountValue: 0,
        discountReason: "",
        discountCode: "",
    });

    // Auto-set Trial Ends At
    useEffect(() => {
        if (formData.plan === "Trial" && !formData.trialEndsAt) {
            const date = new Date();
            date.setDate(date.getDate() + 30);
            setFormData((prev) => ({ ...prev, trialEndsAt: date.toISOString().split("T")[0] }));
        }
    }, [formData.plan]);

    const updateField = (field: string, value: any) =>
        setFormData((prev) => ({ ...prev, [field]: value }));

    const toggleDepartment = (dept: string) => {
        updateField(
            "departments",
            formData.departments.includes(dept)
                ? formData.departments.filter((d) => d !== dept)
                : [...formData.departments, dept]
        );
    };

    const price = PLAN_PRICES[formData.plan];
    const discountAmount =
        formData.discountType === "percentage"
            ? (price * formData.discountValue) / 100
            : formData.discountValue;
    const finalPrice = price - (discountAmount > 0 ? discountAmount : 0);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            // Prepare payload
            const payload = {
                name: formData.name,
                email: formData.email,
                mobile: formData.mobile,
                password: formData.password,
                labName: formData.labName,
                departments: formData.departments,
                plan: formData.plan,
                billingCycle: formData.plan === "Trial" ? undefined : formData.billingCycle,
                status: formData.status,
                trialEndsAt: formData.trialEndsAt,
                // ✅ Discount fields in DTO format
                discountType: formData.discountType,
                discountValue: formData.discountValue,
                discountReason: formData.discountReason,
                discountCode: formData.discountCode,
            };

            await createLab(payload);

            toast({ title: "Lab Created", description: `Lab "${formData.labName}" created successfully!` });
            navigate("/admin/labs");
        } catch (error: any) {
            toast({
                variant: "destructive",
                title: "Error",
                description: error?.response?.data?.message || "Failed to create lab.",
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-6 bg-gray-100">
            <Card className="w-full max-w-4xl shadow-xl rounded-xl border-2">
                <form onSubmit={handleSubmit}>
                    <CardHeader className="text-center pb-4">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center bg-lab-blue rounded-full">
                            <Building2 className="text-white h-7 w-7" />
                        </div>
                        <CardTitle className="text-3xl font-bold">Create New Lab</CardTitle>
                        <p className="text-sm text-muted-foreground">Fill out the information to create a new lab.</p>
                    </CardHeader>

                    <CardContent className="grid grid-cols-3 gap-6">
                        {/* LEFT: LAB OWNER */}
                        <div className="space-y-4">
                            <h2 className="font-semibold text-gray-700">Lab Owner</h2>
                            <InputField label="Owner Name" value={formData.name} onChange={(v) => updateField("name", v)} required />
                            <InputField label="Email" value={formData.email} type="email" onChange={(v) => updateField("email", v)} required />
                            <InputField label="Mobile" value={formData.mobile} onChange={(v) => updateField("mobile", v)} />
                            <InputField label="Password" type="password" value={formData.password} onChange={(v) => updateField("password", v)} required />
                        </div>

                        {/* MIDDLE: LAB DETAILS */}
                        <div className="space-y-4">
                            <h2 className="font-semibold text-gray-700">Lab Details</h2>
                            <InputField label="Lab Name" value={formData.labName} onChange={(v) => updateField("labName", v)} required />

                            <div>
                                <Label>Departments</Label>
                                <div className="flex flex-col gap-1 mt-2">
                                    {DEPARTMENTS.map((dept) => (
                                        <label key={dept} className="flex gap-2 items-center">
                                            <input type="checkbox" checked={formData.departments.includes(dept)} onChange={() => toggleDepartment(dept)} />
                                            <span>{dept}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <SelectField label="Status" value={formData.status} list={STATUSES} onSelect={(v) => updateField("status", v)} />
                        </div>

                        {/* RIGHT: BILLING */}
                        <div className="space-y-4">
                            <h2 className="font-semibold text-gray-700">Billing</h2>

                            <SelectField
                                label="Plan"
                                value={formData.plan}
                                list={PLANS}
                                onSelect={(v) => {
                                    updateField("plan", v);
                                    if (v === "Trial") {
                                        updateField("billingCycle", "");
                                    }
                                }}
                            />

                            {formData.plan === "Trial" ? (
                                <InputField
                                    type="date"
                                    label="Trial Ends At"
                                    value={formData.trialEndsAt}
                                    onChange={(v) => updateField("trialEndsAt", v)}
                                />
                            ) : (
                                <>
                                    <SelectField label="Billing Cycle" value={formData.billingCycle} list={BILLING_CYCLES} onSelect={(v) => updateField("billingCycle", v)} />
                                    <SelectField label="Discount Type" value={formData.discountType} list={["percentage", "fixed"]} onSelect={(v) => updateField("discountType", v)} />
                                    <InputField
                                        type="number"
                                        label={formData.discountType === "percentage" ? "Discount (%)" : "Discount Amount"}
                                        value={formData.discountValue}
                                        onChange={(v) => updateField("discountValue", Number(v))}
                                    />
                                    <InputField label="Discount Reason" value={formData.discountReason} onChange={(v) => updateField("discountReason", v)} />
                                </>
                            )}

                            <p className="text-sm text-gray-500">
                                💰 Final Price: <b>{finalPrice > 0 ? `Rs ${finalPrice.toLocaleString()}` : "Free"}</b>
                            </p>
                        </div>
                    </CardContent>


                    <CardFooter className="flex justify-between items-center p-6">
                        <Button type="button" variant="outline" onClick={() => navigate("/admin/labs")}>
                            <XCircle className="mr-2 h-4 w-4" /> Cancel
                        </Button>
                        <Button type="submit" disabled={isLoading} className="px-8">
                            {isLoading ? "Creating..." : "➕ Create Lab"}
                        </Button>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}

/* 🔹 Reusable Components */
function InputField({ label, value, onChange, required = false, type = "text" }) {
    return (
        <div>
            <Label>{label}</Label>
            <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required} />
        </div>
    );
}

function SelectField({ label, value, list, onSelect }) {
    return (
        <div>
            <Label>{label}</Label>
            <Select value={value} onValueChange={onSelect}>
                <SelectTrigger className="mt-1">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {list.map((item) => (
                        <SelectItem key={item} value={item}>
                            {item}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

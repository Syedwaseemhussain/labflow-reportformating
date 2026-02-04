import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, XCircle, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardContent, CardFooter, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { createLab } from "../api/labsAdminApi";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const PLAN_PRICES: Record<string, number> = {
    Trial: 0,
    Basic: 2500,
    Standard: 5000,
    Premium: 10000,
};

const PLANS = ["Trial", "Basic", "Standard", "Premium"];
const BILLING_CYCLES = ["Monthly", "Quarterly", "Yearly"];
const STATUSES = ["Active", "Suspended"];
const DEPARTMENTS = ["Pathology", "Radiology"];

export default function CreateLabForm() {
    const navigate = useNavigate();
    const { toast } = useToast();

    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        mobile: "",
        password: "",
        labName: "",
        departments: [] as string[],
        plan: "Trial",
        billingCycle: "",
        status: "Active",
        trialEndsAt: "",
        discountType: "percentage",
        discountValue: 0,
        discountReason: "",
        discountCode: "",
    });

    useEffect(() => {
        if (formData.plan === "Trial") {
            const date = new Date();
            date.setDate(date.getDate() + 30);
            setFormData((prev) => ({
                ...prev,
                trialEndsAt: date.toISOString().split("T")[0],
                billingCycle: "",
            }));
        }
    }, [formData.plan]);

    const updateField = (field: string, value: any) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const toggleDepartment = (dept: string) => {
        updateField(
            "departments",
            formData.departments.includes(dept)
                ? formData.departments.filter((d) => d !== dept)
                : [...formData.departments, dept]
        );
    };

    const price = PLAN_PRICES[formData.plan] || 0;
    const discountAmount =
        formData.discountType === "percentage"
            ? (price * formData.discountValue) / 100
            : formData.discountValue;

    const finalPrice = price - discountAmount;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const payload = {
                name: formData.name,
                email: formData.email,
                mobile: formData.mobile,
                password: formData.password,
                labName: formData.labName,
                departments: formData.departments,
                plan: formData.plan,
                billingCycle:
                    formData.plan === "Trial" ? undefined : formData.billingCycle,
                status: formData.status,
                trialEndsAt: formData.plan === "Trial" ? formData.trialEndsAt : undefined,
                discountType:
                    formData.plan === "Trial" ? undefined : formData.discountType,
                discountValue:
                    formData.plan === "Trial" ? undefined : formData.discountValue,
                discountReason:
                    formData.plan === "Trial" ? undefined : formData.discountReason,
                discountCode:
                    formData.plan === "Trial" ? undefined : formData.discountCode,
            };

            const res = await createLab(payload);

            toast({
                title: "Lab Created ✅",
                description: `"${formData.labName}" added successfully — next billing will apply when invoice is generated.`,
            });

            navigate("//labflow_admin/labs");
        } catch (err: any) {
            toast({
                variant: "destructive",
                title: "Error ❌",
                description:
                    err?.response?.data?.message || "Something went wrong while creating lab",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <div className="min-h-screen flex items-center justify-center px-6 bg-gray-100">
                <Card className="w-full max-w-4xl shadow-xl rounded-2xl border">
                    <form onSubmit={handleSubmit}>
                        <CardHeader className="text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center bg-[#0A2463] rounded-full mb-2">
                                <Building2 className="text-white h-7 w-7" />
                            </div>
                            <CardTitle className="text-2xl font-bold">
                                Create Tenant Lab
                            </CardTitle>
                        </CardHeader>

                        <CardContent className="grid grid-cols-3 gap-5 p-6">
                            {/* OWNER */}
                            <InputField
                                label="Owner Name"
                                value={formData.name}
                                onChange={(v) => updateField("name", v)}
                                required
                            />
                            {/* Email */}
                            <InputField
                                label="Email"
                                value={formData.email}
                                type="email"
                                onChange={(v) => updateField("email", v)}
                                required
                            />
                            {/* Mobile */}
                            <InputField
                                label="Mobile"
                                value={formData.mobile}
                                onChange={(v) => updateField("mobile", v)}
                            />
                            {/* Password */}
                            <InputField
                                label="Password"
                                value={formData.password}
                                type="password"
                                onChange={(v) => updateField("password", v)}
                                required
                            />

                            {/* LAB */}
                            <InputField
                                label="Lab Name"
                                value={formData.labName}
                                onChange={(v) => updateField("labName", v)}
                                required
                            />
                            {/* Departments */}
                            <div>
                                <Label>Departments</Label>
                                <div className="flex flex-col gap-2 mt-2">
                                    {DEPARTMENTS.map((dept) => (
                                        <label key={dept} className="flex gap-2 items-center">
                                            <input type="checkbox"
                                                checked={formData.departments.includes(dept)}
                                                onChange={() => toggleDepartment(dept)}
                                            />
                                            <span>{dept}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            {/* STATUS */}
                            <SelectField
                                label="Status"
                                value={formData.status}
                                list={STATUSES}
                                onSelect={(v) => updateField("status", v)}
                            />

                            {/* BILLING */}
                            <SelectField
                                label="Plan"
                                value={formData.plan}
                                list={PLANS}
                                onSelect={(v) => updateField("plan", v)}
                            />
                            {formData.plan === "Trial" && (
                                <Select onValueChange={(days) => {
                                    const today = new Date();
                                    const end = new Date(today);
                                    end.setDate(today.getDate() + Number(days));
                                    updateField("trialEndsAt", end.toISOString().split("T")[0]); // ✅ Sends proper ISO date
                                }}>
                                    <SelectTrigger><SelectValue placeholder="Select Trial Duration" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="7">7 Days</SelectItem>
                                        <SelectItem value="15">15 Days</SelectItem>
                                        <SelectItem value="30">30 Days</SelectItem>
                                    </SelectContent>
                                </Select>
                            )}

                            {formData.plan !== "Trial" && (
                                <SelectField
                                    label="Billing Cycle"
                                    value={formData.billingCycle}
                                    list={BILLING_CYCLES}
                                    onSelect={(v) => updateField("billingCycle", v)}
                                />
                            )}

                            {formData.plan !== "Trial" && (
                                <>
                                    <SelectField
                                        label="Discount Type"
                                        value={formData.discountType}
                                        list={["percentage", "fixed"]}
                                        onSelect={(v) => updateField("discountType", v)}
                                    />
                                    <InputField
                                        label={formData.discountType === "percentage"
                                            ? "Discount (%)"
                                            : "Discount Amount"}
                                        value={formData.discountValue}
                                        type="number"
                                        onChange={(v) => updateField("discountValue", Number(v))}
                                    />
                                    <InputField
                                        label="Discount Reason"
                                        value={formData.discountReason}
                                        onChange={(v) => updateField("discountReason", v)}
                                    />
                                </>
                            )}



                            <p className="text-sm text-gray-500">
                                💰 Final Price: <b>{finalPrice > 0 ? `Rs ${finalPrice.toLocaleString()}` : "Free"}</b>
                            </p>
                        </CardContent>

                        <CardFooter className="flex justify-between p-6">
                            <Button type="button" variant="outline" onClick={() => navigate("//labflow_admin/labs")}>
                                <XCircle className="mr-2 h-4 w-4" /> Cancel
                            </Button>
                            <Button type="submit" disabled={loading}>
                                {loading ? "Saving…" : "➕ Save Lab"}
                            </Button>
                        </CardFooter>
                    </form>
                </Card>
            </div>
        </>
    );
}

/* REUSABLE */
function InputField({ label, value, onChange, required = false, type = "text" }) {
    return (
        <div>
            <Label>{label}</Label>
            <Input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                required={required}
            />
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

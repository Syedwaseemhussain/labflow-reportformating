import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { User, Phone, Mail, Award, FileText, X, Plus } from "lucide-react";

interface Doctor {
    id?: string;
    name: string;
    qualification: string[];
    pmdcNumber: string;
    phone: string;
    email: string;
    showOnReport: boolean;
}

interface AddDoctorDialogProps {
    open: boolean;
    onClose: () => void;
    onSubmit: (doctor: Doctor) => Promise<void>;
    initialDoctor?: Doctor | null;
}

export default function AddDoctorDialog({ open, onClose, onSubmit, initialDoctor }: AddDoctorDialogProps) {
    const { toast } = useToast();
    const [doctor, setDoctor] = useState<Doctor>({
        name: "",
        qualification: [],
        pmdcNumber: "",
        phone: "",
        email: "",
        showOnReport: true,
    });
    const [qualificationInput, setQualificationInput] = useState("");
    const [saving, setSaving] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (open) {
            setDoctor(
                initialDoctor
                    ? {
                        ...initialDoctor,
                        qualification: Array.isArray(initialDoctor.qualification)
                            ? initialDoctor.qualification
                            : (initialDoctor.qualification
                                ? String(initialDoctor.qualification).split(",").map((q) => q.trim()).filter(Boolean)
                                : []),
                    }
                    : {
                        name: "",
                        qualification: [],
                        pmdcNumber: "",
                        phone: "",
                        email: "",
                        showOnReport: true,
                    }
            );
            setQualificationInput("");
            setErrors({});
        }
    }, [initialDoctor, open]);

    const handleChange = (field: keyof Doctor, value: any) => {
        setDoctor((prev) => ({ ...prev, [field]: value }));
        // Clear error when user starts typing
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: "" }));
        }
    };

    const formatPhoneNumber = (phone: string) => {
        // Remove all non-digits
        const digits = phone.replace(/\D/g, '');

        // Format as 03XX-XXXXXXX
        if (digits.length >= 4) {
            return digits.slice(0, 4) + '-' + digits.slice(4, 11);
        }
        return digits;
    };

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const formatted = formatPhoneNumber(e.target.value);
        handleChange("phone", formatted);
    };

    const addQualification = () => {
        const trimmed = qualificationInput.trim();
        if (trimmed && !doctor.qualification.includes(trimmed)) {
            handleChange("qualification", [...doctor.qualification, trimmed]);
            setQualificationInput("");
        }
    };

    const removeQualification = (index: number) => {
        handleChange("qualification", doctor.qualification.filter((_, i) => i !== index));
    };

    const handleQualificationKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addQualification();
        }
    };

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        if (!doctor.name.trim()) {
            newErrors.name = "Doctor name is required";
        }

        if (doctor.phone && !/^03\d{2}-\d{7}$/.test(doctor.phone)) {
            newErrors.phone = "Phone format should be 03XX-XXXXXXX";
        }

        if (doctor.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(doctor.email)) {
            newErrors.email = "Please enter a valid email address";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSave = async () => {
        if (!validateForm()) {
            toast({
                title: "Please fix the errors",
                description: "Check the highlighted fields and try again.",
                variant: "destructive"
            });
            return;
        }

        setSaving(true);
        try {
            await onSubmit({ ...doctor, qualification: doctor.qualification });
            
            onClose();
        } catch (error) {
            let msg =
                error?.response?.data?.message ||
                error?.message ||
                "Failed to save doctor";
            if (Array.isArray(msg)) msg = msg.join(", ");
            toast({
                title: "Error saving doctor",
                description: msg,
                variant: "destructive"
            });
        } finally {
            setSaving(false);
        }
    };


    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <User className="h-5 w-5 text-primary" />
                        {initialDoctor ? "Edit Doctor" : "Add New Doctor"}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Name Field */}
                    <div className="space-y-2">
                        <Label htmlFor="name" className="flex items-center gap-2">
                            <User className="h-4 w-4" />
                            Doctor Name <span className="text-destructive">*</span>
                        </Label>
                        <Input
                            id="name"
                            value={doctor.name}
                            onChange={e => handleChange("name", e.target.value)}
                            placeholder="Dr. Asad Mehmood"
                            autoFocus
                            className={errors.name ? "border-destructive" : ""}
                        />
                        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
                    </div>

                    {/* Qualifications Field */}
                    <div className="space-y-2">
                        <Label className="flex items-center gap-2">
                            <Award className="h-4 w-4" />
                            Qualifications
                        </Label>
                        <div className="flex gap-2">
                            <Input
                                value={qualificationInput}
                                onChange={e => setQualificationInput(e.target.value)}
                                onKeyDown={handleQualificationKeyPress}
                                placeholder="e.g. MBBS, FCPS"
                                className="flex-1"
                            />
                            <Button
                                type="button"
                                size="sm"
                                onClick={addQualification}
                                disabled={!qualificationInput.trim()}
                            >
                                <Plus className="h-4 w-4" />
                            </Button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {doctor.qualification.map((qual, index) => (
                                <Badge key={index} variant="secondary" className="flex items-center gap-1">
                                    {qual}
                                    <button
                                        type="button"
                                        onClick={() => removeQualification(index)}
                                        className="ml-1 hover:text-destructive"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </Badge>
                            ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Type qualification and press Enter or comma to add
                        </p>
                    </div>

                    {/* PMDC Number */}
                    <div className="space-y-2">
                        <Label htmlFor="pmdc" className="flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            PMDC Number
                        </Label>
                        <Input
                            id="pmdc"
                            value={doctor.pmdcNumber}
                            onChange={e => handleChange("pmdcNumber", e.target.value)}
                            placeholder="e.g. 23456-PMDC"
                        />
                    </div>

                    {/* Phone */}
                    <div className="space-y-2">
                        <Label htmlFor="phone" className="flex items-center gap-2">
                            <Phone className="h-4 w-4" />
                            Phone Number
                        </Label>
                        <Input
                            id="phone"
                            value={doctor.phone}
                            onChange={handlePhoneChange}
                            placeholder="03XX-XXXXXXX"
                            maxLength={12}
                            className={errors.phone ? "border-destructive" : ""}
                        />
                        {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
                    </div>

                    {/* Email */}
                    <div className="space-y-2">
                        <Label htmlFor="email" className="flex items-center gap-2">
                            <Mail className="h-4 w-4" />
                            Email Address
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            value={doctor.email}
                            onChange={e => handleChange("email", e.target.value)}
                            placeholder="doctor@hospital.com"
                            className={errors.email ? "border-destructive" : ""}
                        />
                        {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                    </div>

                    {/* Show on Report Checkbox */}
                    <div className="flex items-center space-x-2 pt-2">
                        <Checkbox
                            id="showOnReport"
                            checked={doctor.showOnReport}
                            onCheckedChange={checked => handleChange("showOnReport", checked)}
                        />
                        <Label htmlFor="showOnReport" className="text-sm font-normal">
                            Display doctor information on patient reports
                        </Label>
                    </div>
                </div>

                <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={saving || !doctor.name.trim()}>
                        {saving ? (
                            <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                                Saving...
                            </>
                        ) : (
                            initialDoctor ? "Update Doctor" : "Add Doctor"
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
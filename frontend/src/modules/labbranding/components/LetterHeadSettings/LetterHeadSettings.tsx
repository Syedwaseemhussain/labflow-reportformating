import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { DEFAULT_BRANDING } from "../../utils/letterheadUtils";
import LabFlowSignatureFormat from "./LabFlowSignatureFormat";
import WelfareReportFormat from "./WelfareReportFormat";
import { useLabProfile } from "@/hooks/useLabProfile";
import LabFlowLegacyFormat from "./LabFlowSignatureFormat";

const API_URL = import.meta.env.VITE_API_URL;

type LetterheadFormat = "labflow" | "welfare";

export default function LetterheadSettings() {
    const { token, user } = useAuth();
    const { lab, loading } = useLabProfile();
    const [letterheadFile, setLetterheadFile] = useState<File | null>(null);
    const [themeColor, setThemeColor] = useState(DEFAULT_BRANDING.themeColor);
    const [accentColor, setAccentColor] = useState(DEFAULT_BRANDING.accentColor);
    const [selectedFormat, setSelectedFormat] = useState<LetterheadFormat>(
        (lab?.letterheadFormat as LetterheadFormat) || "labflow"
    );

    const [preview, setPreview] = useState<any>(null);
    const [isSaving, setIsSaving] = useState(false);

    const [customization, setCustomization] = useState(DEFAULT_BRANDING);

    // Load existing branding
    useEffect(() => {
        async function fetchBranding() {
            try {
                const res = await apiClient.get(`${API_URL}/lab-branding/${user.labId}`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (res.data) {
                    setThemeColor(res.data.themeColor || DEFAULT_BRANDING.themeColor);
                    setAccentColor(res.data.accentColor || DEFAULT_BRANDING.accentColor);
                    setSelectedFormat(res.data.letterheadFormat || "labflow");
                    setPreview(res.data);
                    setCustomization(prev => ({
                        ...prev,
                        ...res.data
                    }));
                }
            } catch (err) {
                console.error(err);
            }
        }
        fetchBranding();
    }, [user.labId, token]);

    useEffect(() => {
        if (lab) {
            setSelectedFormat((lab.letterheadFormat as LetterheadFormat) || "labflow");
            setThemeColor(lab.themeColor || DEFAULT_BRANDING.themeColor);
            setAccentColor(lab.accentColor || DEFAULT_BRANDING.accentColor);

            setCustomization(prev => ({
                ...prev,
                showClinicRegOnReport: lab.showClinicRegOnReport,
                showLegalDisclaimer: lab.showLegalDisclaimer,
                lablogoWatermark: lab.lablogoWatermark,
                showEnglishName: lab.showEnglishName,
                showUrduName: lab.showUrduName,
            }));
        }
    }, [lab]);


    const handleSave = async () => {
        try {
            setIsSaving(true);

            // Ye fields Lab document me directly save honi chahiye
            const brandingData = {
                themeColor,
                accentColor,
                letterheadFormat: selectedFormat,          // "labflow" or "welfare"
                showClinicRegOnReport: customization.showClinicRegOnReport,
                showLegalDisclaimer: customization.showLegalDisclaimer,
                lablogoWatermark: customization.lablogoWatermark,

                // Future-safe: agar Urdu/English name toggle bhi yahin sync karna ho
                showEnglishName: customization.showEnglishName,
                showUrduName: customization.showUrduName,
            };

            // ✅ Same API as Lab Settings
            await apiClient.patch("/lab/profile", brandingData, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            toast.success("Letterhead settings saved successfully!");
        } catch (err) {
            console.error(err);
            toast.error("Failed to save letterhead settings");
        } finally {
            setIsSaving(false);
        }
    };


    const handleCustomizationChange = (field: string, value: any) => {
        setCustomization(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSwitchChange = (field: string, checked: boolean) => {
        handleCustomizationChange(field, checked);
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>Letterhead Customization</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Letterhead Format Selection */}
                    <div>
                        <Label className="text-base font-semibold">Select Letterhead Format</Label>
                        <p className="text-sm text-gray-500 mb-4">
                            Choose from professional report formats
                        </p>

                        <RadioGroup
                            value={selectedFormat}
                            onValueChange={(value: LetterheadFormat) => setSelectedFormat(value)}
                            className="grid grid-cols-1 md:grid-cols-2 gap-4"
                        >
                            {/* LabFlow Signature Format */}
                            <div className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${selectedFormat === "labflow"
                                ? "border-blue-500 bg-blue-50"
                                : "border-gray-200 hover:border-gray-300"
                                }`}>
                                <div className="flex items-start space-x-3">
                                    <RadioGroupItem value="labflow" id="labflow" />
                                    <div className="flex-1">
                                        <Label htmlFor="labflow" className="text-lg font-semibold flex items-center">
                                            LabFlow Signature Format
                                        </Label>
                                        <p className="text-sm text-gray-600 mt-1">
                                            Professional medical lab design with Urdu/English support
                                        </p>
                                        <div className="flex space-x-2 mt-2">
                                            <div
                                                className="w-6 h-6 rounded border"
                                                style={{ backgroundColor: themeColor }}
                                                title="Primary Color"
                                            ></div>
                                            <div
                                                className="w-6 h-6 rounded border"
                                                style={{ backgroundColor: accentColor }}
                                                title="Accent Color"
                                            ></div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* HR Report Format */}
                            <div className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${selectedFormat === "welfare"
                                ? "border-green-500 bg-green-50"
                                : "border-gray-200 hover:border-gray-300"
                                }`}>
                                <div className="flex items-start space-x-3">
                                    <RadioGroupItem value="welfare" id="welfare" />
                                    <div className="flex-1">
                                        <Label htmlFor="hr" className="text-lg font-semibold flex items-center">
                                            Welfare Report Format
                                        </Label>
                                        <p className="text-sm text-gray-600 mt-1">
                                            Simple format for HR and administrative reports
                                        </p>
                                        <div className="flex space-x-2 mt-2">
                                            <div className="w-6 h-6 rounded bg-gray-600 border"></div>
                                            <div className="w-6 h-6 rounded bg-gray-400 border"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </RadioGroup>
                    </div>

                    {/* Color Customization */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-gray-50 rounded-lg">
                        <div className="space-y-4">
                            <Label className="text-base font-semibold">Color Scheme</Label>

                            <div className="flex items-center gap-4">
                                <div>
                                    <Label>Primary Color</Label>
                                    <div className="flex items-center gap-2 mt-1">
                                        <input
                                            type="color"
                                            value={themeColor}
                                            onChange={(e) => setThemeColor(e.target.value)}
                                            className="h-10 w-20 rounded border cursor-pointer"
                                        />
                                        <span className="text-sm font-mono bg-white px-2 py-1 rounded border">
                                            {themeColor}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div>
                                    <Label>Accent Color</Label>
                                    <div className="flex items-center gap-2 mt-1">
                                        <input
                                            type="color"
                                            value={accentColor}
                                            onChange={(e) => setAccentColor(e.target.value)}
                                            className="h-10 w-20 rounded border cursor-pointer"
                                        />
                                        <span className="text-sm font-mono bg-white px-2 py-1 rounded border">
                                            {accentColor}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Display Options */}
                        <div className="space-y-4">
                            <Label className="text-base font-semibold">Display Options</Label>

                            <div className="flex items-center justify-between">
                                <Label htmlFor="showEnglish">Show English Name</Label>
                                <Switch
                                    id="showEnglish"
                                    checked={customization.showEnglishName}
                                    onCheckedChange={(checked) => handleSwitchChange("showEnglishName", checked)}
                                />
                            </div>

                            <div className="flex items-center justify-between">
                                <Label htmlFor="showUrdu">Show Urdu Name</Label>
                                <Switch
                                    id="showUrdu"
                                    checked={customization.showUrduName}
                                    onCheckedChange={(checked) => handleSwitchChange("showUrduName", checked)}
                                />
                            </div>

                            <div className="flex items-center justify-between">
                                <Label htmlFor="showClinicReg">Show Clinic Registration</Label>
                                <Switch
                                    id="showClinicReg"
                                    checked={customization.showClinicRegOnReport}
                                    onCheckedChange={(checked) => handleSwitchChange("showClinicRegOnReport", checked)}
                                />
                            </div>

                            <div className="flex items-center justify-between">
                                <Label htmlFor="showLegalDisclaimer">Show Legal Disclaimer</Label>
                                <Switch
                                    id="showLegalDisclaimer"
                                    checked={customization.showLegalDisclaimer}
                                    onCheckedChange={(checked) => handleSwitchChange("showLegalDisclaimer", checked)}
                                />
                            </div>

                            <div className="flex items-center justify-between">
                                <Label htmlFor="lablogoWatermark">Show Lab Logo as Watermark</Label>
                                <Switch
                                    id="lablogoWatermark"
                                    checked={customization.lablogoWatermark}
                                    onCheckedChange={(checked) => handleCustomizationChange("lablogoWatermark", checked)}
                                />
                            </div>



                        </div>
                    </div>

                    {/* Lab Information Customization */}
                    {/* Lab Information (Read Only from Lab Profile) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Lab Name */}
                        <div>
                            <Label>Lab Name</Label>
                            <p className="p-2 border rounded bg-gray-100 text-sm text-gray-700">
                                {lab?.name || "Not Set"}
                            </p>
                        </div>

                        {/* Lab Name Urdu */}
                        {lab?.showUrduName && (
                            <div>
                                <Label>Lab Name (Urdu)</Label>
                                <p className="p-2 border rounded bg-gray-100 text-sm text-right urdu-font">
                                    {lab?.nameUrdu || "نہیں دیا گیا"}
                                </p>
                            </div>
                        )}

                        {/* Address */}
                        <div className="md:col-span-2">
                            <Label>Address</Label>
                            <p className="p-2 border rounded bg-gray-100 text-sm text-gray-700">
                                {lab?.address || "Not Provided"}
                            </p>
                        </div>

                        {/* Contact */}
                        <div className="md:col-span-2">
                            <Label>Contact</Label>
                            <p className="p-2 border rounded bg-gray-100 text-sm">{lab?.contact}</p>
                        </div>

                        {/* Clinic Registration Number */}
                        {lab?.showClinicRegOnReport && (
                            <div className="md:col-span-2">
                                <Label>Clinic Registration Number</Label>
                                <p className="p-2 border rounded bg-gray-100 text-sm text-gray-700">
                                    {lab?.clinicRegNumber || "Not Provided"}
                                </p>
                            </div>
                        )}


                        {/* Legal Disclaimer */}
                        {lab?.showLegalDisclaimer && (
                            <div className="md:col-span-2">
                                <Label>Legal Disclaimer</Label>
                                <p className="p-2 border rounded bg-gray-100 text-sm">
                                    {lab?.legalDisclaimer || "No disclaimer added"}
                                </p>
                            </div>
                        )}

                        {/* Footer Note */}
                        <div className="md:col-span-2">
                            <Label>Footer Note</Label>
                            <p className="p-2 border rounded bg-gray-100 text-sm">
                                {lab?.footerNote || "No footer note"}
                            </p>
                        </div>

                    </div>





                    <Button onClick={handleSave} disabled={isSaving} className="w-full md:w-auto">
                        {isSaving ? "Saving..." : "Save Letterhead Settings"}
                    </Button>
                </CardContent>
            </Card>

            {/* Preview */}
            <Card>
                <CardHeader>
                    <CardTitle>
                        Live Preview - {selectedFormat === "labflow" ? "LabFlow Signature Format" : "Welfare Report Format"}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {selectedFormat === "labflow" ? (
                        <LabFlowLegacyFormat
                            data={{
                                labName: lab?.name,
                                labNameUrdu: lab?.nameUrdu,
                                logoUrl: lab?.logoUrl,
                                tagline: lab?.tagline,
                                address: lab?.address,
                                city: lab?.city,
                                contact: lab?.contact,
                                email: lab?.email,
                                clinicRegNumber: lab?.clinicRegNumber,
                                showClinicReg: customization.showClinicRegOnReport,
                                showEnglishName: customization.showEnglishName,
                                showUrduName: customization.showUrduName,
                                enableUrduSupport: true,
                                themeColor: themeColor,
                                accentColor: accentColor,
                                footerNote: lab?.footerNote,
                                legalDisclaimer: lab?.legalDisclaimer,
                                showLegalDisclaimer: customization.showLegalDisclaimer,
                                lablogoWatermark: customization?.lablogoWatermark,

                            }}
                        />

                    ) : (
                        lab && (
                            <WelfareReportFormat
                                data={{
                                    labName: lab?.name || "",
                                    city: lab?.city || "",
                                    address: lab?.address || "",
                                    contact: lab?.contact || "",
                                    email: lab?.email || "",
                                    clinicRegNumber: lab?.clinicRegNumber,
                                    showClinicReg: customization?.showClinicRegOnReport,
                                    legalDisclaimer: customization?.showLegalDisclaimer ? lab?.legalDisclaimer : "",
                                    showLegalDisclaimer: customization?.showLegalDisclaimer,
                                    themeColor: themeColor,
                                    logoUrl: lab?.logoUrl,
                                    lablogoWatermarkUrl: lab?.logoUrl,
                                    lablogoWatermark: customization?.lablogoWatermark,
                                }}
                            />

                        )
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
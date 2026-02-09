import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { DEFAULT_BRANDING } from "../../utils/letterheadUtils";
import LabFlowSignatureFormat from "./LabFlowSignatureFormat";
import IDCHeader from "./IDCFormat";
import WelfareReportFormat from "./WelfareReportFormat";
import TraditionalFormat from "./TraditionalFormat";
import { useLabProfile } from "@/hooks/useLabProfile";
import LabFlowLegacyFormat from "./LabFlowSignatureFormat";
import { Save, Palette, Eye, Settings } from "lucide-react";
import { IfHasPermission } from "@/components/secure/IfHasPermission";

const API_URL = import.meta.env.VITE_API_URL;

type LetterheadFormat = "labflow" | "welfare" | "IDC" | "traditional";

export default function LetterheadSettings() {
    const { user } = useAuth();
    const { toast } = useToast();
    const { lab, loading } = useLabProfile();
    const [themeColor, setThemeColor] = useState(DEFAULT_BRANDING.themeColor);
    const [accentColor, setAccentColor] = useState(DEFAULT_BRANDING.accentColor);
    const [selectedFormat, setSelectedFormat] = useState<LetterheadFormat>(
        (lab?.letterheadFormat as LetterheadFormat) || "labflow"
    );

    const [isSaving, setIsSaving] = useState(false);
    const [customization, setCustomization] = useState(DEFAULT_BRANDING);

    useEffect(() => {
        if (selectedFormat === "welfare") {
            // Welfare me Urdu automatically disable
            setCustomization(prev => ({
                ...prev,
                showUrduName: false
            }));
        }
    }, [selectedFormat]);

    // Load existing branding
    useEffect(() => {
        async function fetchBranding() {
            try {
                const res = await apiClient.get("/lab/profile", {
                });
                if (res.data) {
                    setThemeColor(res.data.themeColor || DEFAULT_BRANDING.themeColor);
                    setAccentColor(res.data.accentColor || DEFAULT_BRANDING.accentColor);
                    setSelectedFormat(res.data.letterheadFormat || "labflow");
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
    }, [user.labId]);

    useEffect(() => {
        if (lab) {
            setSelectedFormat((lab.letterheadFormat as LetterheadFormat) || "labflow");
            setThemeColor(lab.themeColor || DEFAULT_BRANDING.themeColor);
            setAccentColor(lab.accentColor || DEFAULT_BRANDING.accentColor);

            setCustomization(prev => ({
                ...prev,
                showAffiliatedLogo: !!lab.affiliationLogoUrl,
                showClinicRegOnReport: lab.showClinicRegOnReport,
                showLegalDisclaimer: lab.showLegalDisclaimer,
                lablogoWatermark: lab.lablogoWatermark,
                showEnglishName: lab.showEnglishName,
                showUrduName: lab.showUrduName,
                useWelfareFormat: lab.useWelfareFormat,
                projectText: lab.projectText,
                ngoName: lab.ngoName,
            }));
        }
    }, [lab]);

    const handleSave = async () => {
        try {
            setIsSaving(true);

            const brandingData = {
                themeColor,
                accentColor,
                letterheadFormat: selectedFormat,
                showAffiliatedLogo: customization.showAffiliatedLogo,
                showClinicRegOnReport: customization.showClinicRegOnReport,
                showLegalDisclaimer: customization.showLegalDisclaimer,
                lablogoWatermark: customization.lablogoWatermark,
                showEnglishName: customization.showEnglishName,
                showUrduName: customization.showUrduName,
                useWelfareFormat: customization.useWelfareFormat,
                projectText: customization.projectText,
                ngoName: customization.ngoName,
            };

            await apiClient.patch("/lab/profile", brandingData);

            toast({ title: "Letterhead settings saved successfully" });
        } catch (err) {
            console.error(err);
            toast({
                title: "Failed to save settings", variant: "destructive"
            });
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
        <IfHasPermission permission="view_letter_head">
            <div className="space-y-6">
                {/* Header Section */}
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Letterhead Design</h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-2 max-w-2xl mx-auto">
                        Customize your lab report appearance and branding. Changes update in real-time.
                    </p>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                    {/* Center Column - Page Design & Preview */}
                    <div className="xl:col-span-3 space-y-6">
                        {/* Format Selection */}
                        <Card className="dark:bg-gray-800 dark:border-gray-700">
                            <CardHeader className="pb-4">
                                <CardTitle className="flex items-center gap-2 text-xl justify-center dark:text-white">
                                    <Settings className="h-5 w-5" />
                                    Report Format Design
                                </CardTitle>
                                <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                                    Choose the layout style for your medical reports
                                </p>
                            </CardHeader>
                            <CardContent>
                                <RadioGroup
                                    value={selectedFormat}
                                    onValueChange={(value: LetterheadFormat) => setSelectedFormat(value)}
                                    className="grid grid-cols-4 gap-4 max-w-4xl mx-auto"
                                >
                                    {/* --- LabFlow --- */}
                                    <div className={`border-2 rounded-xl p-4 cursor-pointer transition-all hover:shadow-md ${selectedFormat === "labflow"
                                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-400 shadow-sm"
                                        : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 bg-white dark:bg-gray-700"
                                        }`}>
                                        <div className="flex items-start space-x-3">
                                            <RadioGroupItem
                                                value="labflow"
                                                id="labflow"
                                                className="dark:border-gray-400"
                                            />
                                            <div className="flex-1">
                                                <Label
                                                    htmlFor="labflow"
                                                    className="text-lg font-semibold flex items-center dark:text-white"
                                                >
                                                    LabFlow Format
                                                </Label>
                                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                                                    Modern medical lab design
                                                </p>
                                                <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                                                    ✓ Urdu Supported
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* --- Welfare --- */}
                                    <div className={`border-2 rounded-xl p-4 cursor-pointer transition-all hover:shadow-md ${selectedFormat === "welfare"
                                        ? "border-green-500 bg-green-50 dark:bg-green-900/20 dark:border-green-400 shadow-sm"
                                        : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 bg-white dark:bg-gray-700"
                                        }`}>
                                        <div className="flex items-start space-x-3">
                                            <RadioGroupItem
                                                value="welfare"
                                                id="welfare"
                                                className="dark:border-gray-400"
                                            />
                                            <div className="flex-1">
                                                <Label
                                                    htmlFor="welfare"
                                                    className="text-lg font-semibold flex items-center dark:text-white"
                                                >
                                                    Welfare Format
                                                </Label>
                                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                                                    For administrative use
                                                </p>
                                                <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                                                    ✗ Urdu Not Supported
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* --- Third Format --- */}
                                    <div className={`border-2 rounded-xl p-4 cursor-pointer transition-all hover:shadow-md ${selectedFormat === "IDC"
                                        ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20 dark:border-purple-400 shadow-sm"
                                        : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 bg-white dark:bg-gray-700"
                                        }`}>
                                        <div className="flex items-start space-x-3">
                                            <RadioGroupItem
                                                value="IDC"
                                                id="IDC"
                                                className="dark:border-gray-400"
                                            />
                                            <div className="flex-1">
                                                <Label
                                                    htmlFor="IDC"
                                                    className="text-lg font-semibold flex items-center dark:text-white"
                                                >
                                                    SimpleFormat
                                                </Label>
                                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                                                    Clean & simple design
                                                </p>
                                                <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                                                    ✓ Urdu Supported
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* --- Fourth Format --- */}
                                    <div className={`border-2 rounded-xl p-4 cursor-pointer transition-all hover:shadow-md ${selectedFormat === "traditional"
                                        ? "border-purple-500 bg-purple-50 dark:bg-purple-900/20 dark:border-purple-400 shadow-sm"
                                        : "border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 bg-white dark:bg-gray-700"
                                        }`}>
                                        <div className="flex items-start space-x-3">
                                            <RadioGroupItem
                                                value="traditional"
                                                id="traditional"
                                                className="dark:border-gray-400"
                                            />
                                            <div className="flex-1">
                                                <Label
                                                    htmlFor="traditional"
                                                    className="text-lg font-semibold flex items-center dark:text-white"
                                                >
                                                    Traditional Format
                                                </Label>
                                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                                                    Traditional & Legacy design
                                                </p>
                                                <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                                                    ✓ Urdu Supported
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </RadioGroup>
                            </CardContent>
                        </Card>

                        {/* Color Customization */}
                        <Card className="dark:bg-gray-800 dark:border-gray-700">
                            <CardHeader className="pb-4">
                                <CardTitle className="flex items-center gap-2 text-xl justify-center dark:text-white">
                                    <Palette className="h-5 w-5" />
                                    Color Scheme Design
                                </CardTitle>
                                <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                                    Customize your brand colors for reports
                                </p>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-base font-semibold dark:text-white">Primary Color</Label>
                                            <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                                                Header, Lines
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                                            <input
                                                type="color"
                                                value={themeColor}
                                                onChange={(e) => setThemeColor(e.target.value)}
                                                className="h-12 w-12 rounded-lg border-2 border-gray-300 dark:border-gray-600 cursor-pointer shadow-sm"
                                            />
                                            <div className="flex-1">
                                                <Input
                                                    value={themeColor}
                                                    onChange={(e) => setThemeColor(e.target.value)}
                                                    className="font-mono text-sm dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                                                    placeholder="#3AA1A8"
                                                />
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                    Used for headers and main elements
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <Label className="text-base font-semibold dark:text-white">Accent Color</Label>
                                            <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                                                Buttons, Highlights
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                                            <input
                                                type="color"
                                                value={accentColor}
                                                onChange={(e) => setAccentColor(e.target.value)}
                                                className="h-12 w-12 rounded-lg border-2 border-gray-300 dark:border-gray-600 cursor-pointer shadow-sm"
                                            />
                                            <div className="flex-1">
                                                <Input
                                                    value={accentColor}
                                                    onChange={(e) => setAccentColor(e.target.value)}
                                                    className="font-mono text-sm dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                                                    placeholder="#0f766e"
                                                />
                                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                    Used for highlights and accents
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Live Preview - Centered */}
                        <CardContent>
                            <div className="flex justify-center">
                                <div className="max-w-2xl w-full">
                                    {selectedFormat === "labflow" ? (
                                        <LabFlowLegacyFormat
                                            data={{
                                                labName: lab?.name,
                                                labNameUrdu: lab?.nameUrdu,
                                                logoUrl: lab?.logoUrl,
                                                affiliatedlogoUrl: customization.showAffiliatedLogo
                                                    ? lab?.affiliationLogoUrl
                                                    : undefined,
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
                                    ) : selectedFormat === "welfare" ? (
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
                                                    accentColor: accentColor,
                                                    logoUrl: lab?.logoUrl,
                                                    lablogoWatermarkUrl: lab?.logoUrl,
                                                    lablogoWatermark: customization?.lablogoWatermark,
                                                    useWelfareFormat: customization.useWelfareFormat,
                                                    projectText: customization.projectText,
                                                    ngoName: customization.ngoName,
                                                    affiliatedlogoUrl: customization.showAffiliatedLogo
                                                        ? lab?.affiliationLogoUrl
                                                        : undefined,
                                                }}
                                            />
                                        )
                                    ) : selectedFormat === "IDC" ? (
                                        lab && (
                                            <IDCHeader
                                                data={{
                                                    labName: lab?.name || "",
                                                    labNameUrdu: lab?.nameUrdu || "",
                                                    tagline: lab?.tagline || "IMAGING & LAB SERVICES",
                                                    address: lab?.address || "",
                                                    city: lab?.city || "",
                                                    contact: lab?.contact || "",
                                                    email: lab?.email || "",
                                                    logoUrl: lab?.logoUrl,
                                                    affiliatedlogoUrl: customization.showAffiliatedLogo
                                                        ? lab?.affiliationLogoUrl
                                                        : undefined,
                                                    lablogoWatermark: customization.lablogoWatermark,

                                                    // Toggles
                                                    showEnglishName: customization.showEnglishName,
                                                    showUrduName: customization.showUrduName,

                                                    // Colors
                                                    themeColor: themeColor,
                                                    accentColor: accentColor,

                                                    // Registration
                                                    clinicRegNumber: lab?.clinicRegNumber,
                                                    showClinicReg: customization.showClinicRegOnReport,

                                                    // Footer
                                                    footerNote: lab?.footerNote,
                                                    legalDisclaimer: lab?.legalDisclaimer,
                                                    showLegalDisclaimer: customization.showLegalDisclaimer,

                                                }}
                                            />
                                        )
                                    ) : selectedFormat === "traditional" ? (
                                        lab && (
                                            <TraditionalFormat
                                                data={{
                                                    labName: lab?.name || "",
                                                    labNameUrdu: lab?.nameUrdu || "",
                                                    tagline: lab?.tagline || "IMAGING & LAB SERVICES",
                                                    address: lab?.address || "",
                                                    city: lab?.city || "",
                                                    contact: lab?.contact || "",
                                                    email: lab?.email || "",
                                                    logoUrl: lab?.logoUrl,
                                                    affiliatedlogoUrl: customization.showAffiliatedLogo
                                                        ? lab?.affiliationLogoUrl
                                                        : undefined,
                                                    lablogoWatermark: customization.lablogoWatermark,

                                                    // Toggles
                                                    showEnglishName: customization.showEnglishName,
                                                    showUrduName: customization.showUrduName,

                                                    // Colors
                                                    themeColor: themeColor,
                                                    accentColor: accentColor,

                                                    // Registration
                                                    clinicRegNumber: lab?.clinicRegNumber,
                                                    showClinicReg: customization.showClinicRegOnReport,

                                                    // Footer
                                                    footerNote: lab?.footerNote,
                                                    legalDisclaimer: lab?.legalDisclaimer,
                                                    showLegalDisclaimer: customization.showLegalDisclaimer,

                                                }}
                                            />
                                        )
                                    ) : null}
                                </div>
                            </div>

                            <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 max-w-2xl mx-auto">
                                <p className="text-sm text-blue-700 dark:text-blue-300 text-center">
                                    All changes update instantly. Click "Save Settings" to apply to all future reports.
                                </p>
                            </div>
                        </CardContent>
                    </div>

                    {/* Right Column - Display Options */}
                    <div className="xl:col-span-1">
                        <Card className="sticky top-6 dark:bg-gray-800 dark:border-gray-700">
                            <CardHeader className="pb-4">
                                <CardTitle className="text-xl dark:text-white">Display Options</CardTitle>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Configure what appears on your reports
                                </p>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                        <div>
                                            <Label htmlFor="showEnglish" className="font-medium dark:text-white">English Name</Label>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Show lab name in English</p>
                                        </div>
                                        <Switch
                                            id="showEnglish"
                                            checked={customization.showEnglishName}
                                            onCheckedChange={(checked) => handleSwitchChange("showEnglishName", checked)}
                                        />
                                    </div>

                                    <div className={`flex items-center justify-between p-3 rounded-lg transition-colors ${selectedFormat === "welfare"
                                        ? "bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600"
                                        : "hover:bg-gray-50 dark:hover:bg-gray-700"
                                        }`}>
                                        <div>
                                            <Label htmlFor="showUrdu" className="font-medium dark:text-white">Urdu Name</Label>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                {selectedFormat === "welfare"
                                                    ? "Not available in Welfare format"
                                                    : "Show lab name in Urdu"
                                                }
                                            </p>
                                        </div>
                                        <Switch
                                            id="showUrdu"
                                            checked={customization.showUrduName}
                                            onCheckedChange={(checked) => handleSwitchChange("showUrduName", checked)}
                                            disabled={selectedFormat === "welfare"}
                                        />
                                    </div>

                                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                        <div>
                                            <Label htmlFor="affiliatedlogo" className="font-medium dark:text-white">Affiliated Authority Logo</Label>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Display Affiliated Authority Logo</p>
                                        </div>
                                        <Switch
                                            id="affiliatedlogo"
                                            checked={customization.showAffiliatedLogo}
                                            onCheckedChange={(checked) => handleSwitchChange("showAffiliatedLogo", checked)}
                                        />
                                    </div>

                                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                        <div>
                                            <Label htmlFor="showClinicReg" className="font-medium dark:text-white">Registration Number</Label>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Display clinic registration</p>
                                        </div>
                                        <Switch
                                            id="showClinicReg"
                                            checked={customization.showClinicRegOnReport}
                                            onCheckedChange={(checked) => handleSwitchChange("showClinicRegOnReport", checked)}
                                        />
                                    </div>

                                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                        <div>
                                            <Label htmlFor="showLegalDisclaimer" className="font-medium dark:text-white">Legal Disclaimer</Label>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Show legal disclaimer text</p>
                                        </div>
                                        <Switch
                                            id="showLegalDisclaimer"
                                            checked={customization.showLegalDisclaimer}
                                            onCheckedChange={(checked) => handleSwitchChange("showLegalDisclaimer", checked)}
                                        />
                                    </div>

                                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                        <div>
                                            <Label htmlFor="lablogoWatermark" className="font-medium dark:text-white">Logo Watermark</Label>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Use logo as background watermark</p>
                                        </div>
                                        <Switch
                                            id="lablogoWatermark"
                                            checked={customization.lablogoWatermark}
                                            onCheckedChange={(checked) => handleCustomizationChange("lablogoWatermark", checked)}
                                        />
                                    </div>

                                    {/* Welfare Project Settings - Sidebar ke andar */}
                                    {selectedFormat === "welfare" && (
                                        <div className="space-y-4 border-t dark:border-gray-600 pt-4 mt-4">
                                            <div className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                                <div>
                                                    <Label htmlFor="welfareProject" className="font-medium dark:text-white">Welfare Project</Label>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">Enable welfare project format</p>
                                                </div>
                                                <Switch
                                                    id="welfareProject"
                                                    checked={customization.useWelfareFormat || false}
                                                    onCheckedChange={(checked) => handleSwitchChange("useWelfareFormat", checked)}
                                                />
                                            </div>

                                            {customization.useWelfareFormat && (
                                                <div className="space-y-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                                                    <div>
                                                        <Label htmlFor="projectText" className="font-medium text-sm dark:text-white">Project Text</Label>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Display text before organization name</p>
                                                        <Input
                                                            id="projectText"
                                                            value={customization.projectText || "a project of"}
                                                            onChange={(e) => handleCustomizationChange("projectText", e.target.value)}
                                                            placeholder="a project of"
                                                            className="w-full dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                                                        />
                                                    </div>

                                                    <div>
                                                        <Label htmlFor="ngoName" className="font-medium text-sm dark:text-white">Organization Name</Label>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">Name of the welfare foundation/NGO</p>
                                                        <Input
                                                            id="ngoName"
                                                            value={customization.ngoName || ""}
                                                            onChange={(e) => handleCustomizationChange("ngoName", e.target.value)}
                                                            placeholder="S & T Welfare Foundation"
                                                            className="w-full dark:bg-gray-600 dark:border-gray-500 dark:text-white"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <Button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="w-full mt-4"
                                    size="lg"
                                >
                                    <Save className="h-4 w-4 mr-2" />
                                    {isSaving ? "Saving Changes..." : "Save Settings"}
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </IfHasPermission>
    );
}
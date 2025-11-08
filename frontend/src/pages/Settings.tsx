import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import LoadingScreen from "@/components/LoadingScreen";
import { useAuth } from "@/contexts/AuthContext";
import SystemSettings from "@/components/settings/SystemSettings";
import PaymentMethodsView from "@finances/components/PaymentMethodsView";
import { BankCardManagement } from "@finances/components/BankCardManagement";
import { useNavigate } from "react-router-dom";
import { useLabFormat } from "@/hooks/useLabFormat";
import { useLabProfile } from "@/hooks/useLabProfile";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import DoctorsTab from "@/modules/labbranding/components/DoctorsTab";
import { useLocation } from "react-router-dom";
import { UrduText } from "@/components/UrduText";
import { Loader2, Upload, X, CheckCircle, AlertCircle } from "lucide-react";
import LetterHeadSettings from "@/modules/labbranding/components/LetterHeadSettings/LetterHeadSettings";




const TABS: Array<"profile" | "system" | "payments"> = ["profile", "system", "payments"];

export default function Settings({ isOnboarding = false }) {
  const { toast } = useToast();
  const { user, token, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const { refresh: refreshSettings } = useLabFormat();
  const { lab, setLab, loading: labLoading, refetch: refetchLab } = useLabProfile();

  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"profile" | "system" | "payments">("profile");
  const [unlockedTabIndex, setUnlockedTabIndex] = useState(0);
  const [showBanner, setShowBanner] = useState(true);
  const location = useLocation();

  const [logoUploadState, setLogoUploadState] = useState<{
    isUploading: boolean;
    progress: number;
    status: 'idle' | 'uploading' | 'success' | 'error';
    message: string;
  }>({
    isUploading: false,
    progress: 0,
    status: 'idle',
    message: ''
  });

  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash && ['profile', 'doctors', 'system', 'payments', 'letterhead'].includes(hash)) {
      setActiveTab(hash);
    }
  }, [location.hash]);

  useEffect(() => {
    const timeout = setTimeout(() => setShowBanner(false), 100000);
    return () => clearTimeout(timeout);
  }, []);

  const toggleDepartment = (dept: string, checked: boolean) => {
    const updated = checked
      ? [...(lab?.departments || []), dept]
      : (lab?.departments || []).filter((d) => d !== dept);
    handleChange("departments", updated);
  };

  const handleChange = (key: keyof typeof lab, value: any) => {
    if (!lab) return;
    setLab((prev) => ({ ...prev!, [key]: value }));
  };

  const handleSave = async () => {
    if (!lab) return;
    setIsSaving(true);
    const {
      _id, uniqueId, createdAt, updatedAt, __v, shortCode,
      userCount, patientsCount, testsThisMonth, monthlyRevenue, joinDate,
      owner,
      ...cleanLab
    } = lab;
    try {
      await apiClient.patch("/lab/profile", cleanLab, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({ title: "Profile updated successfully" });
      if (isOnboarding) {
        const currentIdx = TABS.indexOf(activeTab);
        if (currentIdx < TABS.length - 1) {
          setUnlockedTabIndex(currentIdx + 1);
          setActiveTab(TABS[currentIdx + 1]);
        }
      }
    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !lab) return;

    // ✅ فائل والیڈیشن
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setLogoUploadState({
        isUploading: false,
        progress: 0,
        status: 'error',
        message: 'Invalid file type. Please upload JPG, JPEG, PNG, or WEBP files.'
      });
      e.target.value = '';
      return;
    }

    const maxSize = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSize) {
      setLogoUploadState({
        isUploading: false,
        progress: 0,
        status: 'error',
        message: 'File too large. Please upload an image smaller than 2MB.'
      });
      e.target.value = '';
      return;
    }

    // اپلوڈ شروع کریں
    setLogoUploadState({
      isUploading: true,
      progress: 0,
      status: 'uploading',
      message: 'Uploading logo...'
    });

    const formData = new FormData();
    formData.append("file", file);

    try {
      // Simulate progress (optional - if your API supports progress events)
      const progressInterval = setInterval(() => {
        setLogoUploadState(prev => ({
          ...prev,
          progress: Math.min(prev.progress + 10, 90)
        }));
      }, 200);

      const res = await apiClient.post("/upload/logo", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setLogoUploadState(prev => ({ ...prev, progress }));
          }
        },
      });

      clearInterval(progressInterval);

      const { url } = res.data;
      setLab((prev) => ({ ...prev!, logoUrl: url }));

      // پروفائل اپڈیٹ کریں
      await apiClient.patch("/lab/profile", { logoUrl: url }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setLogoUploadState({
        isUploading: false,
        progress: 100,
        status: 'success',
        message: 'Logo uploaded successfully!'
      });

      toast({ title: "Logo uploaded successfully" });

      // 3 سیکنڈ بعد status reset کریں
      setTimeout(() => {
        setLogoUploadState({
          isUploading: false,
          progress: 0,
          status: 'idle',
          message: ''
        });
      }, 3000);

    } catch (err) {
      console.error("Upload failed:", err);
      setLogoUploadState({
        isUploading: false,
        progress: 0,
        status: 'error',
        message: 'Failed to upload logo. Please try again.'
      });

      toast({
        title: "Failed to upload logo",
        variant: "destructive",
        description: "Please check your connection and try again."
      });
    } finally {
      e.target.value = ''; // ان پٹ ری سیٹ کریں
    }
  };

  const removeLogo = async () => {
    if (!lab?.logoUrl) return;

    try {
      setLogoUploadState({
        isUploading: true,
        progress: 0,
        status: 'uploading',
        message: 'Removing logo...'
      });

      // لوگو URL ختم کریں
      setLab((prev) => ({ ...prev!, logoUrl: '' }));

      // ڈیٹا بیس اپڈیٹ کریں
      await apiClient.patch("/lab/profile", { logoUrl: '' }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setLogoUploadState({
        isUploading: false,
        progress: 0,
        status: 'success',
        message: 'Logo removed successfully!'
      });

      toast({ title: "Logo removed successfully" });

      setTimeout(() => {
        setLogoUploadState({
          isUploading: false,
          progress: 0,
          status: 'idle',
          message: ''
        });
      }, 3000);

    } catch (err) {
      console.error("Remove logo failed:", err);
      setLogoUploadState({
        isUploading: false,
        progress: 0,
        status: 'error',
        message: 'Failed to remove logo'
      });
    }
  };

  const handleSystemSaved = () => {
    setUnlockedTabIndex(2);
    setActiveTab("payments");
  };

  const handleFinish = async () => {
    setIsSaving(true);
    try {
      await apiClient.patch("/settings", { settingsCompleted: true }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const res = await apiClient.get("/users/me", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const raw = res.data;
      setUser({
        _id: raw._id,
        name: raw.name,
        email: raw.email,
        themePreference: raw.themePreference,
        role: typeof raw.role === "object" && raw.role.name
          ? raw.role
          : { name: "guest", permissions: [] },
      });

      await refreshSettings();
      await refetchLab();

      toast({ title: "Setup Complete. Welcome!" });

      setTimeout(() => {
        window.location.href = "/dashboard";
      }, 1000);
    } catch {
      toast({ title: "Failed to complete onboarding", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };
  //console.log("🔍 Full Lab Data From API:", lab);


  const onboardingTabProps = isOnboarding
    ? {
      value: activeTab,
      onValueChange: (val: any) => {
        const idx = TABS.indexOf(val);
        if (idx <= unlockedTabIndex) setActiveTab(val);
      },
    }
    : { value: activeTab, onValueChange: setActiveTab };

  if (labLoading || !lab) {
    return <LoadingScreen />;
  }

  return (
    <div className="animate-fade-in px-4 sm:px-0">
      {isOnboarding && showBanner && (
        <div className="fixed top-0 left-0 right-0 z-50 px-4 py-3 bg-lab-blue text-white text-sm text-center shadow-md">
          🎉 Welcome to LabFlow, <strong>{user?.name?.split(" ")[0]}</strong>! Let's complete your lab setup.
        </div>
      )}
      <h1 className="font-bold text-3xl mb-6">Settings</h1>
      <Tabs {...onboardingTabProps} className="space-y-4">
        <TabsList>
          <IfHasPermission permission="edit_lab_details">
            <TabsTrigger value="profile" disabled={isOnboarding && unlockedTabIndex < 0}>
              Lab Profile
            </TabsTrigger>
          </IfHasPermission>

          <IfHasPermission permission="manage_system_preferences">
            <TabsTrigger value="system" disabled={isOnboarding && unlockedTabIndex < 1}>
              System
            </TabsTrigger>
          </IfHasPermission>
          <IfHasPermission permission="payments_methods">
            <TabsTrigger value="payments" disabled={isOnboarding && unlockedTabIndex < 2}>
              Payments & Cards
            </TabsTrigger>
          </IfHasPermission>

          <IfHasPermission permission="view_letter_head">
            <TabsTrigger value="letterhead" disabled={isOnboarding && unlockedTabIndex < 3}>
              Letterhead Settings
            </TabsTrigger>
          </IfHasPermission>


          <IfHasPermission permission="view_lab_staff_doctors">
            <TabsTrigger value="doctors">Lab Staff Doctors</TabsTrigger>
          </IfHasPermission>
        </TabsList>

        {/* === PROFILE TAB === */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Lab Profile</CardTitle>
              <CardDescription>
                Manage laboratory branding and general report settings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 px-2 sm:px-4">

              {/* 🔹 SECTION 1: BASIC INFORMATION */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Basic Information</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Lab Name */}
                  <div className="space-y-2">
                    <Label htmlFor="lab-name" className="text-sm font-medium">Laboratory Name *</Label>
                    <Input
                      id="lab-name"
                      value={lab.name}
                      onChange={(e) => handleChange("name", e.target.value)}
                      placeholder="e.g. Khan Diagnostic Laboratory"
                      className="w-full"
                    />
                  </div>

                  {/* Tagline */}
                  <div className="space-y-2">
                    <Label htmlFor="tagline" className="text-sm font-medium">Tagline</Label>
                    <Input
                      id="tagline"
                      value={lab.tagline}
                      placeholder="e.g. Trusted Results, Always"
                      onChange={(e) => handleChange("tagline", e.target.value)}
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Short Code */}
                  <div className="space-y-2">
                    <Label htmlFor="shortcode" className="text-sm font-medium">Lab Short Code</Label>
                    <Input
                      id="shortcode"
                      value={lab.shortCode}
                      readOnly
                      className="bg-gray-50 cursor-not-allowed text-gray-500"
                    />
                    <p className="text-xs text-gray-500">Auto-generated unique identifier</p>
                  </div>

                  {/* Departments */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Departments</Label>
                    <div className="flex flex-wrap gap-4 pt-2">
                      <label className="flex items-center gap-2">
                        <Checkbox
                          id="pathology"
                          checked={lab.departments?.includes("Pathology")}
                          onCheckedChange={(checked) => toggleDepartment("Pathology", checked as boolean)}
                        />
                        <span className="text-sm">Pathology</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <Checkbox
                          id="radiology"
                          checked={lab.departments?.includes("Radiology")}
                          onCheckedChange={(checked) => toggleDepartment("Radiology", checked as boolean)}
                        />
                        <span className="text-sm">Radiology</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>



              {/* 🔹 SECTION 2: CONTACT INFORMATION */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Contact Information</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-sm font-medium">Phone Number *</Label>
                    <Input
                      id="phone"
                      value={lab.contact}
                      onChange={(e) => handleChange("contact", e.target.value)}
                      placeholder="+92 300 1234567"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium">Email Address *</Label>
                    <Input
                      id="email"
                      value={lab.email}
                      onChange={(e) => handleChange("email", e.target.value)}
                      placeholder="contact@lab.com"
                      type="email"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address" className="text-sm font-medium">Address (English) *</Label>
                  <Input
                    id="address"
                    value={lab.address}
                    onChange={(e) => handleChange("address", e.target.value)}
                    placeholder="e.g. 123 Main Street, Gulshan-e-Iqbal"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city" className="text-sm font-medium">City *</Label>
                    <Input
                      id="city"
                      value={lab.city}
                      onChange={(e) => handleChange("city", e.target.value)}
                      placeholder="Karachi"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="zip" className="text-sm font-medium">ZIP Code</Label>
                    <Input
                      id="zip"
                      value={lab.zip}
                      onChange={(e) => handleChange("zip", e.target.value)}
                      placeholder="75300"
                    />
                  </div>
                </div>
              </div>



              {/* 🔹 SECTION 3 : REPORT SETTINGS */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Report Settings</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Legal Settings */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-3 border rounded-lg bg-white">
                      <Checkbox
                        id="showUnverifiedWatermark"
                        checked={lab.showUnverifiedWatermark !== false}
                        onCheckedChange={(checked) => handleChange("showUnverifiedWatermark", checked)}
                      />
                      <div className="flex-1">
                        <Label htmlFor="showUnverifiedWatermark" className="text-sm font-medium block mb-1">
                          Unverified Watermark
                        </Label>
                        <p className="text-xs text-gray-500">
                          Show "UNVERIFIED" on reports without doctor remarks
                        </p>
                      </div>
                    </div>
                    {/* Lab Logo as WaterMark */}
                    <div className="flex items-center gap-3 p-3 border rounded-lg bg-white">
                      <Checkbox
                        id="lablogoWatermark"
                        checked={lab.lablogoWatermark !== false}
                        onCheckedChange={(checked) => handleChange("lablogoWatermark", checked)}
                      />
                      <div className="flex-1">
                        <Label htmlFor="showUnverifiedWatermark" className="text-sm font-medium block mb-1">
                          Lab Logo as Watermark
                        </Label>
                        <p className="text-xs text-gray-500">
                          Show "Lab Logo as Watermark" on reports.
                        </p>
                      </div>
                    </div>



                    {/* <div className="flex items-center justify-between">
                      <Label htmlFor="showWatermark">Show Watermark</Label>
                      <Switch
                        id="showWatermark"
                        checked={customization.showWatermark}
                        onCheckedChange={(checked) => handleCustomizationChange("showWatermark", checked)}
                      />
                    </div> */}

                    <div className="space-y-2">
                      <Label htmlFor="footerNote" className="text-sm font-medium">Footer Note</Label>
                      <Input
                        id="footerNote"
                        value={lab.footerNote}
                        placeholder="e.g. This is a system-generated report and does not require a signature."
                        onChange={(e) => handleChange("footerNote", e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Registration & Legal */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="clinicRegNumber" className="text-sm font-medium">Clinic Registration</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="clinicRegNumber"
                          value={lab.clinicRegNumber || ""}
                          placeholder="e.g. REG-987654"
                          onChange={e => handleChange("clinicRegNumber", e.target.value)}
                          className="flex-1"
                        />
                        <Checkbox
                          id="showClinicRegOnReport"
                          checked={!!lab.showClinicRegOnReport}
                          onCheckedChange={checked => handleChange("showClinicRegOnReport", checked)}
                        />
                        <Label htmlFor="showClinicRegOnReport" className="text-xs whitespace-nowrap">
                          Show on Report
                        </Label>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="legalDisclaimer" className="text-sm font-medium">Legal Disclaimer</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="legalDisclaimer"
                          value={lab.legalDisclaimer || ""}
                          placeholder="Cannot be challenged in court"
                          onChange={e => handleChange("legalDisclaimer", e.target.value)}
                          disabled={!lab.showLegalDisclaimer}
                          className="flex-1"
                        />
                        <Checkbox
                          id="showLegalDisclaimer"
                          checked={!!lab.showLegalDisclaimer}
                          onCheckedChange={checked => handleChange("showLegalDisclaimer", checked as boolean)}
                        />
                        <Label htmlFor="showLegalDisclaimer" className="text-xs whitespace-nowrap">
                          Show on Report
                        </Label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 🔹 SECTION 4: URDU LANGUAGE SUPPORT */}
              <div className="space-y-4 border rounded-lg p-4 bg-blue-50/50">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900">Urdu Language Support</h3>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="enableUrdu"
                      checked={lab.enableUrduSupport || false}
                      onCheckedChange={(checked) => handleChange("enableUrduSupport", checked)}
                    />
                    <Label htmlFor="enableUrdu" className="text-sm font-medium cursor-pointer">
                      Enable Urdu Support
                    </Label>
                  </div>
                </div>

                {lab.enableUrduSupport && (
                  <div className="space-y-4 mt-4 pl-4 border-l-2 border-blue-200">
                    {/* Urdu Lab Name */}
                    <div className="space-y-2">
                      <Label htmlFor="lab-name-urdu" className="text-sm font-medium">Laboratory Name (Urdu)</Label>
                      <div className="space-y-2">
                        <Input
                          id="lab-name-urdu"
                          value={lab.nameUrdu || ""}
                          onChange={(e) => handleChange("nameUrdu", e.target.value)}
                          placeholder="e.g. ایس اینڈ ٹی میڈیکل سٹی"
                          className="urdu-font text-right w-full"
                        />
                        {lab.nameUrdu && (
                          <div className="p-3 border rounded-lg bg-white">
                            <p className="text-xs text-gray-500 mb-2 font-medium">Preview:</p>
                            <UrduText className="text-lg font-semibold text-gray-800">
                              {lab.nameUrdu}
                            </UrduText>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Urdu Address */}
                    {/* <div className="space-y-2">
                      <Label htmlFor="address-urdu" className="text-sm font-medium">Address (Urdu)</Label>
                      <div className="space-y-2">
                        <Input
                          id="address-urdu"
                          value={lab.addressUrdu || ""}
                          onChange={(e) => handleChange("addressUrdu", e.target.value)}
                          placeholder="e.g. مین بازار، کشمیر روڈ، نارا"
                          className="urdu-font text-right w-full"
                        />
                        {lab.addressUrdu && (
                          <div className="p-3 border rounded-lg bg-white">
                            <p className="text-xs text-gray-500 mb-2 font-medium">Preview:</p>
                            <UrduText className="text-sm text-gray-700">
                              {lab.addressUrdu}
                            </UrduText>
                          </div>
                        )}
                      </div>
                    </div> */}

                    {/* Display Options */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div className="space-y-3">
                        <Label className="text-sm font-medium">Name Display</Label>
                        <div className="space-y-2">
                          {/* ----- Only English ------- */}
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="nameDisplay"
                              value="english"
                              checked={!lab.showUrduName}
                              onChange={() => handleChange("showUrduName", false)}
                              className="text-blue-600"
                            />
                            <span className="text-sm">English Only</span>
                          </label>
                          {/* ----- Only Urdu ------- */}
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="nameDisplay"
                              value="urdu"
                              checked={!lab.showEnglishName && lab.showUrduName}
                              onChange={() => {
                                handleChange("showEnglishName", false);
                                handleChange("showUrduName", true);
                              }}
                              className="text-blue-600"
                            />
                            <span className="text-sm">Urdu Only</span>
                          </label>
                          {/* ----- Both English & Urdu ------- */}
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="nameDisplay"
                              value="both"
                              checked={lab.showUrduName && lab.showEnglishName !== false}
                              onChange={() => {
                                handleChange("showUrduName", true);
                                handleChange("showEnglishName", true);
                              }}
                              className="text-blue-600"
                            />
                            <span className="text-sm">Both Languages</span>
                          </label>
                        </div>
                      </div>

                      {/* <div className="space-y-3">
                        <Label className="text-sm font-medium">Address Display</Label>
                        <div className="space-y-2">
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="addressDisplay"
                              value="english"
                              checked={!lab.showUrduAddress}
                              onChange={() => handleChange("showUrduAddress", false)}
                              className="text-blue-600"
                            />
                            <span className="text-sm">English Only</span>
                          </label>
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="addressDisplay"
                              value="urdu"
                              checked={lab.showUrduAddress}
                              onChange={() => handleChange("showUrduAddress", true)}
                              className="text-blue-600"
                            />
                            <span className="text-sm">Urdu Only</span>
                          </label>
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="addressDisplay"
                              value="both"
                              checked={lab.showUrduAddress && lab.showEnglishAddress !== false}
                              onChange={() => {
                                handleChange("showUrduAddress", true);
                                handleChange("showEnglishAddress", true);
                              }}
                              className="text-blue-600"
                            />
                            <span className="text-sm">Both Languages</span>
                          </label>
                        </div>
                      </div> */}
                    </div>
                  </div>
                )}
              </div>

              {/* 🔹 SECTION 5: BRANDING */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 border-b pb-2">Branding</h3>

                <div className="space-y-2">
                  <Label htmlFor="logo" className="text-sm font-medium">Lab Logo</Label>

                  {/* Custom File Upload Area */}
                  {/* Upload Status Display */}
                  {logoUploadState.status !== 'idle' && (
                    <div className={`p-4 rounded-lg border ${logoUploadState.status === 'success'
                      ? 'bg-green-50 border-green-200'
                      : logoUploadState.status === 'error'
                        ? 'bg-red-50 border-red-200'
                        : 'bg-blue-50 border-blue-200'
                      }`}>
                      <div className="flex items-center gap-3">
                        {logoUploadState.status === 'uploading' && (
                          <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />
                        )}
                        {logoUploadState.status === 'success' && (
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        )}
                        {logoUploadState.status === 'error' && (
                          <AlertCircle className="h-5 w-5 text-red-600" />
                        )}
                        <div className="flex-1">
                          <p className={`text-sm font-medium ${logoUploadState.status === 'success'
                            ? 'text-green-800'
                            : logoUploadState.status === 'error'
                              ? 'text-red-800'
                              : 'text-blue-800'
                            }`}>
                            {logoUploadState.message}
                          </p>

                          {/* Progress Bar */}
                          {logoUploadState.status === 'uploading' && (
                            <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${logoUploadState.progress}%` }}
                              ></div>
                            </div>
                          )}
                        </div>

                        {/* Close Button */}
                        <button
                          onClick={() => setLogoUploadState({
                            isUploading: false,
                            progress: 0,
                            status: 'idle',
                            message: ''
                          })}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Upload Area */}
                  <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${logoUploadState.isUploading
                    ? 'border-blue-300 bg-blue-25'
                    : 'border-gray-300 hover:border-gray-400'
                    }`}>
                    <input
                      type="file"
                      id="logo"
                      onChange={handleLogoUpload}
                      accept=".jpg,.jpeg,.png,.webp"
                      disabled={logoUploadState.isUploading}
                      className="hidden"
                    />
                    <label
                      htmlFor="logo"
                      className={`cursor-pointer block ${logoUploadState.isUploading ? 'pointer-events-none opacity-60' : ''}`}
                    >
                      <div className="flex flex-col items-center justify-center gap-3">
                        {logoUploadState.isUploading ? (
                          <Loader2 className="h-10 w-10 text-blue-600 animate-spin" />
                        ) : (
                          <Upload className="h-10 w-10 text-gray-400" />
                        )}
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {logoUploadState.isUploading ? 'Uploading...' : 'Click to upload logo'}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            JPG, JPEG, PNG, WEBP files only • Max 2MB
                          </p>
                          <p className="text-xs text-blue-600 font-medium mt-1">
                            Recommended: 512×512 (App) or 1024×1024 (Print)
                          </p>
                        </div>
                      </div>
                    </label>
                  </div>

                  {/* Current Logo Preview */}
                  {lab.logoUrl && (
                    <div className="mt-6 p-4 border rounded-lg bg-gray-50">
                      <p className="text-sm font-medium text-gray-700 mb-3">Current Logo:</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <img
                            src={lab.logoUrl}
                            alt="Lab Logo"
                            className="h-20 w-20 rounded-lg border shadow-sm object-cover"
                          />
                          <div>
                            <p className="text-sm font-medium text-gray-900">Logo Active</p>
                            <p className="text-xs text-gray-500">This logo will appear on your reports</p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={removeLogo}
                          disabled={logoUploadState.isUploading}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          {logoUploadState.isUploading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            'Remove Logo'
                          )}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* No Logo State */}
                  {!lab.logoUrl && logoUploadState.status === 'idle' && (
                    <div className="text-center py-8 text-gray-500">
                      <Upload className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-sm">No logo uploaded yet</p>
                      <p className="text-xs mt-1">Upload a logo to brand your laboratory reports</p>
                    </div>
                  )}
                </div>
              </div>

              {/* 🔹 SAVE BUTTON */}
              <div className="pt-6 border-t">
                <Button
                  onClick={handleSave}
                  disabled={isSaving || logoUploadState.isUploading}
                  className="w-full sm:w-auto"
                  size="lg"
                >
                  {isOnboarding ? "Save & Continue" : isSaving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Rest of your tabs remain same... */}
        <TabsContent value="doctors"><DoctorsTab /></TabsContent>
        <TabsContent value="letterhead">  <LetterHeadSettings />        </TabsContent>
        <TabsContent value="system">
          <SystemSettings
            isOnboarding={isOnboarding}
            isSaving={isSaving}
            activeTab={activeTab}
            onContinue={handleSystemSaved}
          />
        </TabsContent>
        <TabsContent value="payments">
          <div className="flex flex-col gap-8">
            <PaymentMethodsView />
            <BankCardManagement />
          </div>
          {isOnboarding && (
            <div className="pt-4 flex">
              <Button onClick={handleFinish} disabled={isSaving}>
                {isSaving ? "Finishing..." : "Finish"}
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
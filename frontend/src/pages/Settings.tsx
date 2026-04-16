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
import { LabProfile, useLabProfile } from "@/hooks/useLabProfile";
import { syncBrandingCache } from "@/hooks/useLabBranding";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import DoctorsTab from "@/modules/labbranding/components/DoctorsTab";
import { useLocation } from "react-router-dom";
import { UrduText } from "@/components/UrduText";
import { Loader2, Upload, X, CheckCircle, AlertCircle } from "lucide-react";
import LetterHeadSettings, { buildAvailableLogos } from "@/modules/labbranding/components/LetterHeadSettings/LetterHeadSettings";
import EnhancedReportDesigner from "@/modules/labbranding/components/LetterHeadSettings/EnhancedReportDesigner";
import { LetterheadConfig, normalizeLetterheadConfig } from "@/modules/labbranding/utils/Letterheadconfig";
import LetterheadPreview from "@/modules/labbranding/components/LetterHeadSettings/LetterheadPreview";

const TABS: Array<"profile" | "system" | "payments"> = ["profile", "system", "payments"];
const URDU_DEBUG_SAMPLE = "پرفیکٹ میڈیکل لیب فیضان عثمان";

function debugUrduField(stage: string, value: string | undefined, extra?: Record<string, unknown>) {
  if (!import.meta.env.DEV) return;
  const safeValue = value ?? "";
  console.debug("[settings-urdu]", {
    stage,
    value: safeValue,
    length: safeValue.length,
    exactSampleMatch: safeValue === URDU_DEBUG_SAMPLE,
    ...extra,
  });
}

export default function Settings({ isOnboarding = false }) {
  const { toast } = useToast();
  const { user, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const { refresh: refreshSettings } = useLabFormat();
  const { lab, setLab, loading: labLoading, refetch: refetchLab } = useLabProfile();
  const [letterheadConfig, setLetterheadConfig] = useState<LetterheadConfig | null>(null);
  const [letterheadEditorMode, setLetterheadEditorMode] = useState<"standard" | "enhanced">("standard");

  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"profile" | "system" | "payments">("profile");
  const [unlockedTabIndex, setUnlockedTabIndex] = useState(0);
  const [showBanner, setShowBanner] = useState(true);
  const location = useLocation();


  type UploadState = {
    isUploading: boolean;
    progress: number;
    status: 'idle' | 'uploading' | 'success' | 'error';
    message: string;
  };
  // lab logo
  const [logoUploadState, setLogoUploadState] = useState<UploadState>({
    isUploading: false,
    progress: 0,
    status: 'idle',
    message: ''
  });

  //affiliated institue logo
  const [affiliationUploadState, setAffiliationUploadState] = useState<UploadState>({
    isUploading: false,
    progress: 0,
    status: 'idle',
    message: ''
  });

  // Save function for letterhead config
  const saveLetterheadConfig = async () => {
    if (!letterheadConfig || !lab) return;
    try {
      const normalizedBaseConfig = normalizeLetterheadConfig(
        { ...lab, letterheadConfig },
        lab._id ?? user?.labId ?? "unknown"
      );
      const normalizedConfig: LetterheadConfig = {
        ...normalizedBaseConfig,
        reportDesigner: {
          ...normalizedBaseConfig.reportDesigner,
          enabled:
            letterheadEditorMode === "enhanced" &&
            (normalizedBaseConfig.reportDesigner?.bodyElements?.length ?? 0) > 0,
        },
      };
      debugUrduField("save-payload", normalizedConfig.nameConfig?.urdu, {
        showUrdu: normalizedConfig.nameConfig?.showUrdu,
      });
      const res = await apiClient.patch("/lab/profile", { letterheadConfig: normalizedConfig });

      setLetterheadConfig(normalizedConfig);
      debugUrduField("save-response", res?.data?.letterheadConfig?.nameConfig?.urdu);
      if (res?.data) {
        setLab(res.data);
        syncBrandingCache(res.data);
      } else {
        syncBrandingCache({ ...lab, letterheadConfig: normalizedConfig });
      }
      toast({ title: "Letterhead settings saved" });
    } catch {
      toast({ title: "Failed to save letterhead", variant: "destructive" });
    }
  };

  // Migration effect (optimized) + default logo slot back-fill
  useEffect(() => {
    if (lab) {
      debugUrduField("fetched-raw", lab?.letterheadConfig?.nameConfig?.urdu ?? lab?.nameUrdu, {
        hasLetterheadConfig: !!lab?.letterheadConfig,
      });
      const cfg = normalizeLetterheadConfig(lab, lab._id ?? user?.labId ?? "unknown");
      debugUrduField("normalized-state", cfg.nameConfig?.urdu, {
        showUrdu: cfg.nameConfig?.showUrdu,
      });
      setLetterheadConfig(cfg);
      setLetterheadEditorMode(
        cfg.reportDesigner?.enabled &&
          (cfg.reportDesigner?.bodyElements?.length ?? 0) > 0
          ? "enhanced"
          : "standard"
      );
    }
  }, [lab, user?.labId]);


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

  const handleChange = <K extends keyof LabProfile>(key: K, value: LabProfile[K]) => {
    setLab(prev => {
      if (!prev) return prev;
      return { ...prev, [key]: value };
    });
  };

  const handleSave = async () => {
    if (!lab) return;
    setIsSaving(true);
    // const allowedUpdate = {
    //   name: lab.name,
    //   tagline: lab.tagline,
    //   contact: lab.contact,
    //   email: lab.email,
    //   address: lab.address,
    //   city: lab.city,
    //   zip: lab.zip,
    //   departments: lab.departments,
    //   footerNote: lab.footerNote,
    //   showUnverifiedWatermark: lab.showUnverifiedWatermark,
    //   lablogoWatermark: lab.lablogoWatermark,
    //   clinicRegNumber: lab.clinicRegNumber,
    //   showClinicRegOnReport: lab.showClinicRegOnReport,
    //   legalDisclaimer: lab.legalDisclaimer,
    //   showLegalDisclaimer: lab.showLegalDisclaimer,
    //   enableUrduSupport: lab.enableUrduSupport,
    //   nameUrdu: lab.nameUrdu,
    //   showUrduName: lab.showUrduName,
    //   showEnglishName: lab.showEnglishName,
    //   affiliationLogoUrl: lab.affiliationLogoUrl,
    //   logoUrl: lab.logoUrl,
    // };
    const {
      _id, uniqueId, createdAt, updatedAt, __v, shortCode,
      userCount, patientsCount, testsThisMonth, monthlyRevenue, joinDate,
      owner, watermarkUrl, expiryDate, plan, status,
      ...cleanLab
    } = lab as any;
    try {
      await apiClient.patch("/lab/profile", cleanLab);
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

  // lab logo uplaod handler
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
    formData.append("type", "lab");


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
          // 🔥 IMPORTANT: override JSON header
          "Content-Type": undefined,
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
      await apiClient.patch("/lab/profile", { logoUrl: url });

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

  // lab logo remove handler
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
      await apiClient.patch("/lab/profile", { logoUrl: '' });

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

  //affiliated logo handler
  const handleAffiliationLogoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !lab) return;

    // ✅ File validation (same as lab logo)
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setAffiliationUploadState({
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
      setAffiliationUploadState({
        isUploading: false,
        progress: 0,
        status: 'error',
        message: 'File too large. Please upload an image smaller than 2MB.'
      });
      e.target.value = '';
      return;
    }

    // ⏫ Start upload
    setAffiliationUploadState({
      isUploading: true,
      progress: 0,
      status: 'uploading',
      message: 'Uploading affiliation logo...'
    });

    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", "affiliation");

    try {
      const res = await apiClient.post("/upload/logo", formData, {
        headers: {
          // 🔥 IMPORTANT: override JSON header
          "Content-Type": undefined,
        },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const progress = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setAffiliationUploadState(prev => ({ ...prev, progress }));
          }
        },
      });

      const { url } = res.data;

      // 🧠 Update local state
      setLab(prev => ({
        ...prev!,
        affiliationLogoUrl: url
      }));

      // 💾 Persist to backend
      await apiClient.patch("/lab/profile", {
        affiliationLogoUrl: url
      });

      setAffiliationUploadState({
        isUploading: false,
        progress: 100,
        status: 'success',
        message: 'Affiliation logo added to reports'
      });

      toast({ title: "Affiliation logo uploaded" });

      setTimeout(() => {
        setAffiliationUploadState({
          isUploading: false,
          progress: 0,
          status: 'idle',
          message: ''
        });
      }, 3000);

    } catch (err) {
      console.error("Affiliation logo upload failed:", err);
      setAffiliationUploadState({
        isUploading: false,
        progress: 0,
        status: 'error',
        message: 'Failed to upload affiliation logo'
      });

      toast({
        title: "Upload failed",
        variant: "destructive"
      });
    } finally {
      e.target.value = '';
    }
  };

  const removeAffiliationLogo = async () => {
    if (!lab?.affiliationLogoUrl) return;

    try {
      setAffiliationUploadState({
        isUploading: true,
        progress: 0,
        status: 'uploading',
        message: 'Removing affiliation logo...'
      });

      await apiClient.patch("/lab/profile", { affiliationLogoUrl: '' });

      setLab(prev => ({ ...prev!, affiliationLogoUrl: '' }));

      setAffiliationUploadState({
        isUploading: false,
        progress: 0,
        status: 'success',
        message: 'Affiliation logo removed'
      });
    } catch {
      setAffiliationUploadState({
        isUploading: false,
        progress: 0,
        status: 'error',
        message: 'Failed to remove affiliation logo'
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
      await apiClient.patch("/settings", { settingsCompleted: true });

      const res = await apiClient.get("/users/me");

      const raw = res.data;
      setUser(prev => {
        if (!prev) return prev;

        return {
          ...prev,                 // 🔑 keeps labId, sessionType
          name: raw.name,
          email: raw.email,
          themePreference: raw.themePreference,
          role:
            typeof raw.role === "object" && raw.role.name
              ? raw.role
              : prev.role,
        };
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
    <div className="animate-fade-in px-4 sm:px-0 dark:bg-gray-900 min-h-screen">
      {isOnboarding && showBanner && (
        <div className="fixed top-0 left-0 right-0 z-50 px-4 py-3 bg-lab-blue text-white text-sm text-center shadow-md dark:bg-blue-600">
          🎉 Welcome to LabFlow, <strong>{user?.name?.split(" ")[0]}</strong>! Let's complete your lab setup.
        </div>
      )}

      <h1 className="font-bold text-3xl mb-6 dark:text-white">Settings</h1>

      <Tabs {...onboardingTabProps} className="space-y-4">
        <TabsList className="bg-gray-100 dark:bg-gray-800">
          <IfHasPermission permission="edit_lab_details">
            <TabsTrigger
              value="profile"
              disabled={isOnboarding && unlockedTabIndex < 0}
              className="data-[state=active]:bg-white data-[state=active]:text-gray-900 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white dark:text-gray-300"
            >
              Lab Profile
            </TabsTrigger>
          </IfHasPermission>

          <IfHasPermission permission="manage_system_preferences">
            <TabsTrigger
              value="system"
              disabled={isOnboarding && unlockedTabIndex < 1}
              className="data-[state=active]:bg-white data-[state=active]:text-gray-900 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white dark:text-gray-300"
            >
              System
            </TabsTrigger>
          </IfHasPermission>

          <IfHasPermission permission="payments_methods">
            <TabsTrigger
              value="payments"
              disabled={isOnboarding && unlockedTabIndex < 2}
              className="data-[state=active]:bg-white data-[state=active]:text-gray-900 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white dark:text-gray-300"
            >
              Payments & Cards
            </TabsTrigger>
          </IfHasPermission>

          <IfHasPermission permission="view_letter_head">
            <TabsTrigger
              value="letterhead"
              disabled={isOnboarding && unlockedTabIndex < 3}
              className="data-[state=active]:bg-white data-[state=active]:text-gray-900 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white dark:text-gray-300"
            >
              Report Format
            </TabsTrigger>
          </IfHasPermission>

          <IfHasPermission permission="view_lab_staff_doctors">
            <TabsTrigger
              value="doctors"
              className="data-[state=active]:bg-white data-[state=active]:text-gray-900 dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white dark:text-gray-300"
            >
              Lab Staff Doctors
            </TabsTrigger>
          </IfHasPermission>
        </TabsList>

        {/* === PROFILE TAB === */}
        <TabsContent value="profile">
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardHeader>
              <CardTitle className="dark:text-white">Lab Profile</CardTitle>
              <CardDescription className="dark:text-gray-400">
                Manage laboratory branding and general report settings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 px-2 sm:px-4">

              {/* 🔹 SECTION 1: BASIC INFORMATION */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b pb-2 dark:border-gray-600">Basic Information</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Lab Name */}
                  <div className="space-y-2">
                    <Label htmlFor="lab-name" className="text-sm font-medium dark:text-gray-300">Laboratory Name *</Label>
                    <Input
                      id="lab-name"
                      value={lab?.name ?? ""}
                      onChange={(e) => handleChange("name", e.target.value)}
                      placeholder="e.g. Khan Diagnostic Laboratory"
                      className="w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    />
                  </div>

                  {/* Tagline */}
                  <div className="space-y-2">
                    <Label htmlFor="tagline" className="text-sm font-medium dark:text-gray-300">Tagline</Label>
                    <Input
                      id="tagline"
                      value={lab?.tagline ?? ""}
                      placeholder="e.g. Trusted Results, Always"
                      onChange={(e) => handleChange("tagline", e.target.value)}
                      className="w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Short Code */}
                  <div className="space-y-2">
                    <Label htmlFor="shortcode" className="text-sm font-medium dark:text-gray-300">Lab Short Code</Label>
                    <Input
                      id="shortcode"
                      value={lab?.shortCode ?? ""}
                      readOnly
                      className="bg-gray-50 dark:bg-gray-600 cursor-not-allowed text-gray-500 dark:text-gray-400"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400">Auto-generated unique identifier</p>
                  </div>

                  {/* Departments */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium dark:text-gray-300">Departments</Label>
                    <div className="flex flex-wrap gap-4 pt-2">
                      <label className="flex items-center gap-2">
                        <Checkbox
                          id="pathology"
                          checked={lab.departments?.includes("Pathology")}
                          onCheckedChange={(checked) => toggleDepartment("Pathology", checked as boolean)}
                        />
                        <span className="text-sm dark:text-gray-300">Pathology</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <Checkbox
                          id="radiology"
                          checked={lab.departments?.includes("Radiology")}
                          onCheckedChange={(checked) => toggleDepartment("Radiology", checked as boolean)}
                        />
                        <span className="text-sm dark:text-gray-300">Radiology</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* 🔹 SECTION 2: CONTACT INFORMATION */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b pb-2 dark:border-gray-600">Contact Information</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-sm font-medium dark:text-gray-300">Phone Number *</Label>
                    <Input
                      id="phone"
                      value={lab?.contact ?? ""}
                      onChange={(e) => handleChange("contact", e.target.value)}
                      placeholder="+92 300 1234567"
                      className="dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium dark:text-gray-300">Email Address *</Label>
                    <Input
                      id="email"
                      value={lab?.email ?? ""}
                      onChange={(e) => handleChange("email", e.target.value)}
                      placeholder="contact@lab.com"
                      type="email"
                      className="dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address" className="text-sm font-medium dark:text-gray-300">Address (English) *</Label>
                  <Input
                    id="address"
                    value={lab?.address ?? ""}
                    onChange={(e) => handleChange("address", e.target.value)}
                    placeholder="e.g. 123 Main Street, Gulshan-e-Iqbal"
                    className="dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city" className="text-sm font-medium dark:text-gray-300">City *</Label>
                    <Input
                      id="city"
                      value={lab?.city ?? ""}
                      onChange={(e) => handleChange("city", e.target.value)}
                      placeholder="Karachi"
                      className="dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="zip" className="text-sm font-medium dark:text-gray-300">ZIP Code</Label>
                    <Input
                      id="zip"
                      value={lab?.zip ?? ""}
                      onChange={(e) => handleChange("zip", e.target.value)}
                      placeholder="75300"
                      className="dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* 🔹 SECTION 3: REPORT Format SETTINGS */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b pb-2 dark:border-gray-600">Report Format Settings</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Legal Settings */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 p-4 border rounded-lg bg-white dark:bg-gray-700 dark:border-gray-600">
                      <Checkbox
                        id="showUnverifiedWatermark"
                        checked={lab.showUnverifiedWatermark !== false}
                        onCheckedChange={(checked) => handleChange("showUnverifiedWatermark", checked)}
                      />
                      <div className="flex-1">
                        <Label htmlFor="showUnverifiedWatermark" className="text-sm font-medium block mb-1 dark:text-gray-300">
                          Unverified Watermark
                        </Label>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Show "UNVERIFIED" on reports without doctor remarks
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 p-3 border rounded-lg bg-white dark:bg-gray-700 dark:border-gray-600">
                      <Checkbox
                        id="lablogoWatermark"
                        checked={lab.lablogoWatermark !== false}
                        onCheckedChange={(checked) => handleChange("lablogoWatermark", checked)}
                      />
                      <div className="flex-1">
                        <Label htmlFor="lablogoWatermark" className="text-sm font-medium block mb-1 dark:text-gray-300">
                          Lab Logo as Watermark
                        </Label>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Show "Lab Logo as Watermark" on reports.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="footerNote" className="text-sm font-medium dark:text-gray-300">Footer Note</Label>
                      <Input
                        id="footerNote"
                        value={lab.footerNote}
                        placeholder="e.g. This is a system-generated report and does not require a signature."
                        onChange={(e) => handleChange("footerNote", e.target.value)}
                        className="dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Registration & Legal */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="clinicRegNumber" className="text-sm font-medium dark:text-gray-300">Clinic Registration</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="clinicRegNumber"
                          value={lab.clinicRegNumber || ""}
                          placeholder="e.g. REG-987654"
                          onChange={e => handleChange("clinicRegNumber", e.target.value)}
                          className="flex-1 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        />
                        <Checkbox
                          id="showClinicRegOnReport"
                          checked={!!lab.showClinicRegOnReport}
                          onCheckedChange={checked => handleChange("showClinicRegOnReport", checked)}
                        />
                        <Label htmlFor="showClinicRegOnReport" className="text-xs whitespace-nowrap dark:text-gray-300">
                          Show on Report
                        </Label>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="legalDisclaimer" className="text-sm font-medium dark:text-gray-300">Legal Disclaimer</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="legalDisclaimer"
                          value={lab.legalDisclaimer || ""}
                          placeholder="Cannot be challenged in court"
                          onChange={e => handleChange("legalDisclaimer", e.target.value)}
                          disabled={!lab.showLegalDisclaimer}
                          className="flex-1 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        />
                        <Checkbox
                          id="showLegalDisclaimer"
                          checked={!!lab.showLegalDisclaimer}
                          onCheckedChange={checked => handleChange("showLegalDisclaimer", checked as boolean)}
                        />
                        <Label htmlFor="showLegalDisclaimer" className="text-xs whitespace-nowrap dark:text-gray-300">
                          Show on Report
                        </Label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 🔹 SECTION 4: URDU LANGUAGE SUPPORT */}
              <div className="space-y-4 border rounded-lg p-4 bg-blue-50/50 dark:bg-blue-900/20 dark:border-blue-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Urdu Language Support</h3>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="enableUrdu"
                      checked={lab.enableUrduSupport || false}
                      onCheckedChange={(checked) => handleChange("enableUrduSupport", checked)}
                    />
                    <Label htmlFor="enableUrdu" className="text-sm font-medium cursor-pointer dark:text-gray-300">
                      Enable Urdu Support
                    </Label>
                  </div>
                </div>

                {lab.enableUrduSupport && (
                  <div className="space-y-4 mt-4 pl-4 border-l-2 border-blue-200 dark:border-blue-700">
                    {/* Urdu Lab Name */}
                    <div className="space-y-2">
                      <Label htmlFor="lab-name-urdu" className="text-sm font-medium dark:text-gray-300">Laboratory Name (Urdu)</Label>
                      <div className="space-y-2">
                        <Input
                          id="lab-name-urdu"
                          value={lab.nameUrdu || ""}
                          onChange={(e) => handleChange("nameUrdu", e.target.value)}
                          placeholder="e.g. ایس اینڈ ٹی میڈیکل سٹی"
                          className="urdu-font text-right w-full dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                        />
                        {lab.nameUrdu && (
                          <div className="p-3 border rounded-lg bg-white dark:bg-gray-700 dark:border-gray-600">
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 font-medium">Preview:</p>
                            <UrduText className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                              {lab.nameUrdu}
                            </UrduText>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Display Options */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div className="space-y-3">
                        <Label className="text-sm font-medium dark:text-gray-300">Name Display</Label>
                        <div className="space-y-2">
                          <label className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="nameDisplay"
                              value="english"
                              checked={!lab.showUrduName}
                              onChange={() => handleChange("showUrduName", false)}
                              className="text-blue-600 dark:text-blue-400"
                            />
                            <span className="text-sm dark:text-gray-300">English Only</span>
                          </label>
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
                              className="text-blue-600 dark:text-blue-400"
                            />
                            <span className="text-sm dark:text-gray-300">Urdu Only</span>
                          </label>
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
                              className="text-blue-600 dark:text-blue-400"
                            />
                            <span className="text-sm dark:text-gray-300">Both Languages</span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 🔹 SECTION 5: BRANDING */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white border-b pb-2 dark:border-gray-600">Branding</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                  {/*------------ --------------------LEFT: Lab Logo--------------------------------------------- */}
                  <div className="space-y-2">
                    <Label htmlFor="lab-logo" className="text-sm font-medium dark:text-gray-300">Lab Logo</Label>

                    {/* Upload Status Display */}
                    {logoUploadState.status !== 'idle' && (
                      <div className={`p-4 rounded-lg border ${logoUploadState.status === 'success'
                        ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800'
                        : logoUploadState.status === 'error'
                          ? 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'
                          : 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800'
                        }`}>
                        <div className="flex items-center gap-3">
                          {logoUploadState.status === 'uploading' && (
                            <Loader2 className="h-5 w-5 text-blue-600 dark:text-blue-400 animate-spin" />
                          )}
                          {logoUploadState.status === 'success' && (
                            <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                          )}
                          {logoUploadState.status === 'error' && (
                            <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                          )}
                          <div className="flex-1">
                            <p className={`text-sm font-medium ${logoUploadState.status === 'success'
                              ? 'text-green-800 dark:text-green-300'
                              : logoUploadState.status === 'error'
                                ? 'text-red-800 dark:text-red-300'
                                : 'text-blue-800 dark:text-blue-300'
                              }`}>
                              {logoUploadState.message}
                            </p>

                            {/* Progress Bar */}
                            {logoUploadState.status === 'uploading' && (
                              <div className="mt-2 w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                                <div
                                  className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300"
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
                            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Upload Area */}
                    <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${logoUploadState.isUploading
                      ? 'border-blue-300 bg-blue-25 dark:border-blue-500 dark:bg-blue-900/20'
                      : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
                      }`}>
                      <input
                        type="file"
                        id="lab-logo"
                        onChange={handleLogoUpload}
                        accept=".jpg,.jpeg,.png,.webp"
                        disabled={logoUploadState.isUploading}
                        className="hidden"
                      />
                      <label
                        htmlFor="lab-logo"
                        className={`cursor-pointer block ${logoUploadState.isUploading ? 'pointer-events-none opacity-60' : ''}`}
                      >
                        <div className="flex flex-col items-center justify-center gap-3">
                          {logoUploadState.isUploading ? (
                            <Loader2 className="h-10 w-10 text-blue-600 dark:text-blue-400 animate-spin" />
                          ) : (
                            <Upload className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                          )}
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {logoUploadState.isUploading ? 'Uploading...' : 'Click to upload logo'}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              JPG, JPEG, PNG, WEBP files only • Max 2MB
                            </p>
                            <p className="text-xs text-blue-600 dark:text-blue-400 font-medium mt-1">
                              Recommended: 512×512 (App) or 1024×1024 (Print)
                            </p>
                          </div>
                        </div>
                      </label>
                    </div>

                    {/* Current Logo Preview */}
                    {lab.logoUrl && (
                      <div className="mt-6 p-4 border rounded-lg bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Current Logo:</p>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <img
                              src={lab.logoUrl}
                              alt="Lab Logo"
                              className="h-12 w-12 sm:h-14 sm:w-14 rounded-md border object-contain"
                            />
                            <div>
                              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Logo Active</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">This logo will appear on your reports</p>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={removeLogo}
                            disabled={logoUploadState.isUploading}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20"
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
                      <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                        <Upload className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                        <p className="text-sm">No logo uploaded yet</p>
                        <p className="text-xs mt-1">Upload a logo to brand your laboratory reports</p>
                      </div>
                    )}
                  </div>
                  {/*------------ -------------------- RIGHT: Regulatory  Logos--------------------------------------------- */}
                  <div>
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold mb-2">
                        Affiliation / Authority Logo (For Reports)
                      </h4>
                      <p className="text-xs text-gray-500 mb-3">
                        Additional logos shown on printed reports only (e.g. PHC logo).
                      </p>



                      {/* Upload Status Display */}
                      {affiliationUploadState.status !== 'idle' && (
                        <div className={`p-4 rounded-lg border ${affiliationUploadState.status === 'success'
                          ? 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800'
                          : affiliationUploadState.status === 'error'
                            ? 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800'
                            : 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800'
                          }`}>
                          <div className="flex items-center gap-3">
                            {affiliationUploadState.status === 'uploading' && (
                              <Loader2 className="h-5 w-5 text-blue-600 dark:text-blue-400 animate-spin" />
                            )}
                            {affiliationUploadState.status === 'success' && (
                              <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                            )}
                            {affiliationUploadState.status === 'error' && (
                              <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                            )}
                            <div className="flex-1">
                              <p className={`text-sm font-medium ${affiliationUploadState.status === 'success'
                                ? 'text-green-800 dark:text-green-300'
                                : affiliationUploadState.status === 'error'
                                  ? 'text-red-800 dark:text-red-300'
                                  : 'text-blue-800 dark:text-blue-300'
                                }`}>
                                {affiliationUploadState.message}
                              </p>

                              {/* Progress Bar */}
                              {affiliationUploadState.status === 'uploading' && (
                                <div className="mt-2 w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                                  <div
                                    className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300"
                                    style={{ width: `${affiliationUploadState.progress}%` }}
                                  ></div>
                                </div>
                              )}
                            </div>

                            {/* Close Button */}
                            <button
                              onClick={() => setAffiliationUploadState({
                                isUploading: false,
                                progress: 0,
                                status: 'idle',
                                message: ''
                              })}
                              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Upload Area */}
                      <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${affiliationUploadState.isUploading
                        ? 'border-blue-300 bg-blue-25 dark:border-blue-500 dark:bg-blue-900/20'
                        : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500'
                        }`}>
                        <input
                          type="file"
                          id="affiliation-logo"
                          onChange={handleAffiliationLogoUpload}
                          accept=".jpg,.jpeg,.png,.webp"
                          disabled={affiliationUploadState.isUploading}
                          className="hidden"
                        />
                        <label
                          htmlFor="affiliation-logo"
                          className={`cursor-pointer block ${affiliationUploadState.isUploading ? 'pointer-events-none opacity-60' : ''}`}
                        >
                          <div className="flex flex-col items-center justify-center gap-3">
                            {affiliationUploadState.isUploading ? (
                              <Loader2 className="h-10 w-10 text-blue-600 dark:text-blue-400 animate-spin" />
                            ) : (
                              <Upload className="h-10 w-10 text-gray-400 dark:text-gray-500" />
                            )}
                            <div>
                              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                                {affiliationUploadState.isUploading ? 'Uploading...' : 'Click to upload lab affiliation logo'}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                JPG, JPEG, PNG, WEBP files only • Max 2MB
                              </p>
                              <p className="text-xs text-blue-600 dark:text-blue-400 font-medium mt-1">
                                Recommended: 512×512 (App) or 1024×1024 (Print)
                              </p>
                            </div>
                          </div>
                        </label>
                      </div>

                      {/* Current Logo Preview */}
                      {lab.affiliationLogoUrl && (
                        <div className="mt-6 p-4 border rounded-lg bg-gray-50 dark:bg-gray-700 dark:border-gray-600">
                          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Affiliation Logo:</p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <img
                                src={lab.affiliationLogoUrl}
                                alt="Lab Affiliation Logo"
                                className="h-12 w-12 sm:h-14 sm:w-14 rounded-md border object-contain"
                              />
                              <div>
                                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Lab Affiliation Logo</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  Shown on printed reports as provided by the laboratory
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={removeAffiliationLogo}
                              disabled={affiliationUploadState.isUploading}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20"
                            >
                              {affiliationUploadState.isUploading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                'Remove from Reports'
                              )}
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* No Logo State */}
                      {/* {!lab.affiliationLogoUrl && affiliationUploadState.status === 'idle' && (
                        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                          <Upload className="h-12 w-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                          <p className="text-sm">No report affiliation logos added</p>
                          <p className="text-xs mt-1">Upload regulatory authority logo on reports</p>
                        </div>
                      )} */}
                    </div>
                  </div>
                </div>
              </div>

              {/* 🔹 SAVE BUTTON */}
              <div className="pt-6 border-t dark:border-gray-700">
                <Button
                  onClick={handleSave}
                  disabled={isSaving || logoUploadState.isUploading || affiliationUploadState.isUploading}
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
        <TabsContent value="letterhead">
          {letterheadConfig ? (
            <div className="space-y-6">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle>Letterhead Designer</CardTitle>
                  <CardDescription>
                    Standard editor ya enhanced report designer me se jo flow chahiye use select karein.
                  </CardDescription>
                  <Tabs
                    value={letterheadEditorMode}
                    onValueChange={(value) => setLetterheadEditorMode(value as "standard" | "enhanced")}
                    className="pt-2"
                  >
                    <TabsList className="grid w-full max-w-md grid-cols-2">
                      <TabsTrigger value="standard">Standard Editor</TabsTrigger>
                      <TabsTrigger value="enhanced">Enhanced Designer</TabsTrigger>
                    </TabsList>
                  </Tabs>
                </CardHeader>
              </Card>

              {letterheadEditorMode === "standard" ? (
                <>
                  <LetterHeadSettings
                    config={letterheadConfig}
                    onChange={setLetterheadConfig}
                    availableLogos={lab ? buildAvailableLogos(lab) : []}
                  />

                  <Card>
                    <CardHeader>
                      <CardTitle>Live Preview</CardTitle>
                      <CardDescription>
                        This is how your report letterhead will look
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <LetterheadPreview config={letterheadConfig} isInvoice={false} />
                    </CardContent>
                  </Card>
                </>
              ) : (
                <EnhancedReportDesigner
                  letterheadConfig={letterheadConfig}
                  onConfigChange={setLetterheadConfig}
                  availableLogos={lab ? buildAvailableLogos(lab) : []}
                />
              )}

              {/* Save Button */}
              <div className="flex justify-end">
                <Button onClick={saveLetterheadConfig} size="lg">
                  Save Letterhead Settings
                </Button>
              </div>
            </div>
          ) : (
            <LoadingScreen />
          )}
        </TabsContent>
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
    </div >
  );
}

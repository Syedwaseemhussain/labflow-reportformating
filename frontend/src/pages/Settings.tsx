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
import { useLabProfile } from "@/hooks/useLabProfile"; // ✅ custom hook
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import DoctorsTab from "@/modules/labbranding/components/DoctorsTab";
import { useLocation } from "react-router-dom";


const TABS: Array<"profile" | "system" | "payments"> = ["profile", "system", "payments"];

export default function Settings({ isOnboarding = false }) {
  const { toast } = useToast();
  const { user, token, logout, setUser } = useAuth();
  const navigate = useNavigate();
  const { refresh: refreshSettings } = useLabFormat();
  const { lab, setLab, loading: labLoading, refetch: refetchLab } = useLabProfile(); // ✅ centralized

  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"profile" | "system" | "payments">("profile");
  const [unlockedTabIndex, setUnlockedTabIndex] = useState(0);

  const [showBanner, setShowBanner] = useState(true);
  const location = useLocation();


  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash && ['profile', 'doctors', 'system', 'payments'].includes(hash)) {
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
    if (!file.type.startsWith("image/")) {
      toast({ title: "Please upload a valid image", variant: "destructive" });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await apiClient.post("/upload/logo", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      const { url } = res.data;
      setLab((prev) => ({ ...prev!, logoUrl: url }));

      await apiClient.patch("/lab/profile", { logoUrl: url }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast({ title: "Logo uploaded successfully" });
    } catch (err) {
      console.error("Upload failed:", err);
      toast({ title: "Failed to upload logo", variant: "destructive" });
    }
  };


  const handleSystemSaved = () => {
    setUnlockedTabIndex(2);       // unlock Payments tab
    setActiveTab("payments");     // move to Payments tab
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
      await refetchLab(); // ✅ refetch fresh data after onboarding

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

          <TabsTrigger value="doctors">Doctors</TabsTrigger>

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
            <CardContent className="space-y-4 px-2 sm:px-4">
              <div className="space-y-2">
                <Label htmlFor="lab-name">Laboratory Name</Label>
                <Input id="lab-name" value={lab.name} onChange={(e) => handleChange("name", e.target.value)} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="tagline">Tagline</Label>
                  <Input
                    id="tagline"
                    value={lab.tagline}
                    placeholder="e.g. Trusted Results, Always"
                    onChange={(e) => handleChange("tagline", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="shortcode">Lab Short Code</Label>
                  <Input id="shortcode" value={lab.shortCode} readOnly className="bg-muted cursor-not-allowed" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">

                {/* Clinic Reg Field */}
                <div className="flex flex-col gap-2">
                  <Label htmlFor="clinicRegNumber" className="font-semibold">Clinic Registration Number</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="clinicRegNumber"
                      value={lab.clinicRegNumber || ""}
                      placeholder="e.g. REG-987654"
                      onChange={e => handleChange("clinicRegNumber", e.target.value)}
                    />
                    <Checkbox
                      id="showClinicRegOnReport"
                      checked={!!lab.showClinicRegOnReport}
                      onCheckedChange={checked => handleChange("showClinicRegOnReport", checked)}
                    />
                    <Label htmlFor="showClinicRegOnReport" className="ml-1 text-xs text-muted-foreground">
                      Show
                    </Label>
                  </div>
                </div>

                {/* Legal Disclaimer Field (One row, all inline) */}
                <div className="flex flex-col gap-2">
                  <Label htmlFor="legalDisclaimer" className="font-semibold">Legal Disclaimer (Header)</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="legalDisclaimer"
                      value={lab.legalDisclaimer || ""}
                      placeholder="Can't challenge it in court"
                      onChange={e => handleChange("legalDisclaimer", e.target.value)}
                      disabled={!lab.showLegalDisclaimer}
                      className={!lab.showLegalDisclaimer ? "bg-muted cursor-not-allowed" : ""}
                    />
                    <Checkbox
                      id="showLegalDisclaimer"
                      checked={!!lab.showLegalDisclaimer}
                      onCheckedChange={checked => handleChange("showLegalDisclaimer", checked as boolean)}
                    />
                    <Label htmlFor="showLegalDisclaimer" className="ml-1 text-xs text-muted-foreground">
                      Show
                    </Label>
                  </div>

                </div>
              </div>






              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input id="phone" value={lab.contact} onChange={(e) => handleChange("contact", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input id="email" value={lab.email} onChange={(e) => handleChange("email", e.target.value)} />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <Label className="sm:min-w-[100px]">Department</Label>
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
                  <label className="flex items-center gap-2">
                    <Checkbox
                      id="pathology"
                      checked={lab.departments?.includes("Pathology")}
                      onCheckedChange={(checked) => toggleDepartment("Pathology", checked as boolean)}
                    />
                    <span>Pathology</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <Checkbox
                      id="radiology"
                      checked={lab.departments?.includes("Radiology")}
                      onCheckedChange={(checked) => toggleDepartment("Radiology", checked as boolean)}
                    />
                    <span>Radiology</span>
                  </label>
                </div>
              </div>


              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input id="address" value={lab.address} onChange={(e) => handleChange("address", e.target.value)} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input id="city" value={lab.city} onChange={(e) => handleChange("city", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zip">ZIP Code</Label>
                  <Input id="zip" value={lab.zip} onChange={(e) => handleChange("zip", e.target.value)} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="footerNote">Footer Note</Label>
                <Input
                  id="footerNote"
                  value={lab.footerNote}
                  placeholder="e.g. This is a system-generated report and does not require a signature."
                  onChange={(e) => handleChange("footerNote", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="logo">Lab Logo</Label>
                <Input type="file" id="logo" onChange={handleLogoUpload} />
                {lab.logoUrl && (
                  <img src={lab.logoUrl} alt="Lab Logo" className="h-16 mt-2 rounded border shadow-sm" />
                )}
              </div>

              <div className="pt-4">
                <Button onClick={handleSave} disabled={isSaving}>
                  {isOnboarding ? "Save & Continue" : isSaving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ------Lab Doctors-------------- */}
        <TabsContent value="doctors"><DoctorsTab /></TabsContent>

        {/* === SYSTEM ===*/}
        <TabsContent value="system">
          <SystemSettings
            isOnboarding={isOnboarding}
            isSaving={isSaving}
            activeTab={activeTab}
            onContinue={handleSystemSaved}


          />

        </TabsContent>


        {/* === PAYMENTS === */}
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

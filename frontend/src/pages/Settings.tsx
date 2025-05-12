import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import SystemSettings from "@/components/settings/SystemSettings"
import {useLabFormat} from "@/hooks/useLabFormat"
import { Checkbox } from "@/components/ui/checkbox";


interface LabProfile {
  name: string;
  tagline?: string;
  logoUrl?: string;
  address?: string;
  contact?: string;
  footerNote?: string;
  shortCode?: string;
  city?: string;
  zip?: string;
  email?: string;
  phone?: string;
  departments?: string[];
}

export default function Settings() {
  const { toast } = useToast();
  const { user, token } = useAuth();
  const [isSaving, setIsSaving] = useState(false);

  const [lab, setLab] = useState<LabProfile>({
    name: "",
    tagline: "",
    logoUrl: "",
    address: "",
    contact: "",
    footerNote: "",
    shortCode: "",
    city: "",
    zip: "",
    email: "",
    phone: "",
    departments:[],
  });


  const toggleDepartment = (dept: string, checked: boolean) => {
      const updated = checked
        ? [...(lab.departments || []), dept]
        : (lab.departments || []).filter((d) => d !== dept);
      handleChange("departments", updated);
    };

  const handleChange = (key: keyof LabProfile, value: string) => {
    setLab((prev) => ({ ...prev, [key]: value }));
  };

  useEffect(() => {
    const fetchLab = async () => {
      if (!user?.labId || !token) return;
      try {
        const res = await apiClient.get("/lab/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setLab(res.data);
      } catch {
        toast({ title: "Failed to load lab profile", variant: "destructive" });
      }
    };
    fetchLab();
  }, [user?.labId, token]);

  const handleSave = async () => {
    setIsSaving(true);
    // 🔥 FILTER unwanted fields from lab object
      const { _id, uniqueId, createdAt, updatedAt, __v, shortCode, ...cleanLab } = lab;
    console.log("🔥 PATCH payload:", cleanLab);
    try {
      await apiClient.patch("/lab/profile", cleanLab, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({ title: "Profile updated successfully" });

    } catch {
      toast({ title: "Failed to save", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isValidImage = file.type.startsWith("image/");
    if (!isValidImage) {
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

      const logoUrl = res.data.url;
      setLab((prev) => ({ ...prev, logoUrl }));

      // Optional: immediately persist logo
      await apiClient.patch("/lab/profile", { logoUrl }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast({ title: "Logo uploaded successfully" });
    } catch {
      toast({ title: "Failed to upload logo", variant: "destructive" });
    }
  };

  return (
    <div className="animate-fade-in px-4 sm:px-0">
      <h1 className="font-bold text-3xl mb-6">Settings</h1>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList>
          <TabsTrigger value="profile">Lab Profile</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>

          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="system">System</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">


          <Card>
            <CardHeader>
              <CardTitle>Lab Profile</CardTitle>
              <CardDescription>
                Manage laboratory branding and general report settings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">

              <div className="space-y-2">
                <Label htmlFor="lab-name">Laboratory Name</Label>
                <Input
                  id="lab-name"
                  value={lab.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                />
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={lab.contact}
                    onChange={(e) => handleChange("contact", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    value={lab.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                  />
                </div>
              </div>

              <div className="flex items-center gap-4">
                <Label className="min-w-[100px]">Department</Label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-1">
                    <Checkbox
                      id="pathology"
                      checked={lab.departments?.includes("Pathology")}
                      onCheckedChange={(checked) => toggleDepartment("Pathology", checked as boolean)}
                    />
                    <span>Pathology</span>
                  </label>
                  <label className="flex items-center gap-1">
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
                <Input
                  id="address"
                  value={lab.address}
                  onChange={(e) => handleChange("address", e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={lab.city}
                    onChange={(e) => handleChange("city", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zip">ZIP Code</Label>
                  <Input
                    id="zip"
                    value={lab.zip}
                    onChange={(e) => handleChange("zip", e.target.value)}
                  />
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
                  <img
                    src={lab.logoUrl}
                    alt="Lab Logo"
                    className="h-16 mt-2 rounded border shadow-sm"
                  />
                )}
              </div>

              <div className="pt-4">
                <Button onClick={handleSave} disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Users */}

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
              <CardDescription>Manage staff accounts and permissions.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <p>This section is under development.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* User Profile */}


        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notification Settings</CardTitle>
              <CardDescription>Configure notification preferences.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {["test-completion", "patient-arrival", "inventory", "email-notifications"].map((id) => (
                <div className="flex items-center justify-between" key={id}>
                  <div className="space-y-0.5">
                    <Label htmlFor={id}>Enable {id.replace(/-/g, " ")}</Label>
                    <p className="text-sm text-muted-foreground">Receive alerts for {id.replace(/-/g, " ")}</p>
                  </div>
                  <Switch id={id} defaultChecked />
                </div>
              ))}
              <div className="pt-4">
                <Button onClick={handleSave}>Save Preferences</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system">
            <SystemSettings />
         {/* <Card>
            <CardHeader>
              <CardTitle>System Settings</CardTitle>
              <CardDescription>Configure system settings and preferences.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <p>This section is under development.</p>
              </div>
            </CardContent>
          </Card>*/}
        </TabsContent>
      </Tabs>
    </div>
  );
}

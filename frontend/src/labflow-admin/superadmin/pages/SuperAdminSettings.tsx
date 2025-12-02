import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Settings, Globe, Shield, Database, Bell, Palette, Save, Upload } from "lucide-react";
import { apiClient } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";

export default function SuperAdminSettings() {

  const [loading, setLoading] = useState(false);
  const [company, setCompany] = useState({
    companyName: "",
    companyAddress: "",
    companyCity: "",
    companyPhone: "",
    companyEmail: "",
    companyLogo: "",
  });


  const [settings, setSettings] = useState({
    // platform fields
    platformName: "LabFlow",
    supportEmail: "support@labflow.com",
    maintenanceMode: false,
    newRegistrations: true,
    emailNotifications: true,
    smsNotifications: false,
    platformMessage: "",
    maxLabsPerAccount: 1,
    trialPeriodDays: 14,

    // invoice fields
    invoiceDueDays: 7,
    invoiceFooterNote: "",
    watermarkEnabled: false,
  });



  const [editMode, setEditMode] = useState(false);

  // ✅ Fetch existing company settings
  useEffect(() => {
    fetchCompanySettings();
  }, []);

  const fetchCompanySettings = async () => {
    try {
      const res = await apiClient.get("/company-settings");
      if (res.data && Object.keys(res.data).length > 0) {
        setCompany({
          companyName: res.data.companyName || "",
          companyAddress: res.data.companyAddress || "",
          companyCity: res.data.companyCity || "",
          companyPhone: res.data.companyPhone || "",
          companyEmail: res.data.companyEmail || "",
          companyLogo: res.data.companyLogo || "",
        });
      }
    } catch (err) {
      console.log("No company settings found, will use defaults");
    }
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid File",
        description: "Please upload an image file (PNG, JPG, JPEG)",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) { // 2MB limit
      toast({
        title: "File Too Large",
        description: "Image size should be less than 2MB",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("logo", file);

      const res = await apiClient.post("/company-settings/upload-logo", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      setCompany({ ...company, companyLogo: res.data.logoUrl });
      toast({
        title: "Logo Uploaded",
        description: "Company logo updated successfully.",
      });
    } catch (err: any) {
      console.error("Logo upload failed:", err);

      let errorMessage = "Failed to upload logo.";
      if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      }

      toast({
        title: "Upload Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveCompany = async () => {
    try {
      setLoading(true);

      // Validate required fields
      if (!company.companyName.trim()) {
        toast({
          title: "Validation Error",
          description: "Company name is required",
          variant: "destructive",
        });
        return;
      }

      const res = await apiClient.post("/company-settings", company);

      toast({
        title: "Company Info Saved",
        description: "Company information updated successfully.",
      });

      setEditMode(false);
      console.log("Company Saved:", res.data);

    } catch (err: any) {
      console.error("Failed to save company info", err);

      let errorMessage = "Failed to save company information.";
      if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      }

      toast({
        title: "Save Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };


  const handleSave = () => {
    console.log("Saving settings:", settings);
  };

  return (

    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Platform Settings</h1>
          <p className="text-gray-600">Configure global platform settings and preferences</p>
        </div>
        <Button onClick={handleSave} className="bg-[#0A2463] hover:bg-[#0A2463]/90">
          <Save className="h-4 w-4 mr-2" />
          Save Changes
        </Button>
      </div>



      {/* Company Information Card */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            <CardTitle>Company Details</CardTitle>
          </div>

          {/* ✅ BUTTONS CARD HEADER MEIN */}
          {!editMode ? (
            <Button
              onClick={() => setEditMode(true)}
              className="bg-[#0A2463] hover:bg-[#0A2463]/90"
            >
              <Settings className="h-4 w-4 mr-2" />
              Edit Company Info
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setEditMode(false);
                  fetchCompanySettings();
                }}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                onClick={saveCompany}
                className="bg-[#0A2463] hover:bg-[#0A2463]/90"
                disabled={loading}
              >
                <Save className="h-4 w-4 mr-2" />
                {loading ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          )}
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Company Name & Email */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="companyName">
                Company Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="companyName"
                value={company.companyName}
                disabled={!editMode}
                onChange={(e) => setCompany({ ...company, companyName: e.target.value })}
                placeholder="Enter your company name"
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                This will appear on all invoices and documents
              </p>
            </div>

            <div>
              <Label htmlFor="companyEmail">Email Address</Label>
              <Input
                id="companyEmail"
                type="email"
                value={company.companyEmail}
                disabled={!editMode}
                onChange={(e) => setCompany({ ...company, companyEmail: e.target.value })}
                placeholder="support@company.com"
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                Support email for customer inquiries
              </p>
            </div>
          </div>

          {/* Address */}
          <div>
            <Label htmlFor="companyAddress">Company Address</Label>
            <Input
              id="companyAddress"
              value={company.companyAddress}
              disabled={!editMode}
              onChange={(e) => setCompany({ ...company, companyAddress: e.target.value })}
              placeholder="Street address, building number"
              className="mt-1"
            />
          </div>

          {/* City & Phone */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="companyCity">City</Label>
              <Input
                id="companyCity"
                value={company.companyCity}
                disabled={!editMode}
                onChange={(e) => setCompany({ ...company, companyCity: e.target.value })}
                placeholder="City"
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="companyPhone">Phone Number</Label>
              <Input
                id="companyPhone"
                value={company.companyPhone}
                disabled={!editMode}
                onChange={(e) => setCompany({ ...company, companyPhone: e.target.value })}
                placeholder="+92 300 1234567"
                className="mt-1"
              />
            </div>
          </div>

          {/* Logo Upload Section */}
          <div className="pt-4 border-t">
            <Label>Company Logo</Label>
            <p className="text-sm text-gray-500 mb-4">
              This logo will appear on invoices, reports, and other documents
            </p>

            <div className="flex items-start gap-6">
              {/* Logo Preview */}
              <div className="flex flex-col items-center">
                <div className="w-32 h-32 border-2 border-dashed rounded-lg flex items-center justify-center overflow-hidden bg-gray-50">
                  {company.companyLogo ? (
                    <img
                      src={company.companyLogo}
                      alt="Company Logo"
                      className="w-full h-full object-contain p-2"
                    />
                  ) : (
                    <div className="text-center p-4">
                      <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center mx-auto mb-2">
                        <span className="text-gray-500 text-sm">Logo</span>
                      </div>
                      <p className="text-xs text-gray-500">No logo uploaded</p>
                    </div>
                  )}
                </div>

                {company.companyLogo && editMode && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-2 text-red-500 hover:text-red-700"
                    onClick={() => setCompany({ ...company, companyLogo: "" })}
                  >
                    Remove Logo
                  </Button>
                )}
              </div>

              {/* Upload Controls */}
              <div className="flex-1">
                <div className="space-y-4">
                  <div>
                    <input
                      type="file"
                      id="logo-upload"
                      accept="image/png, image/jpeg, image/jpg"
                      onChange={handleLogoUpload}
                      className="hidden"
                      disabled={!editMode || loading}
                    />
                    <Label
                      htmlFor="logo-upload"
                      className={`inline-block ${!editMode ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <Button
                        variant="outline"
                        className="gap-2"
                        disabled={!editMode || loading}
                      >
                        <Upload className="h-4 w-4" />
                        {loading ? "Uploading..." : "Upload New Logo"}
                      </Button>
                    </Label>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-medium">Requirements:</p>
                    <ul className="text-xs text-gray-500 space-y-1">
                      <li>• PNG or JPG format only</li>
                      <li>• Maximum file size: 2MB</li>
                      <li>• Recommended dimensions: 300×300 pixels</li>
                      <li>• Transparent background preferred for watermarks</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Current Display Preview */}
          {!editMode && (
            <div className="pt-6 border-t">
              <h3 className="text-sm font-medium mb-3">Preview (as shown on invoices):</h3>
              <div className="bg-gray-50 p-4 rounded-lg border">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold text-gray-800">
                      {company.companyName || "[Company Name]"}
                    </p>
                    {company.companyAddress && (
                      <p className="text-sm text-gray-600">{company.companyAddress}</p>
                    )}
                    {(company.companyCity || company.companyPhone) && (
                      <p className="text-sm text-gray-600">
                        {company.companyCity}
                        {company.companyCity && company.companyPhone && ", "}
                        {company.companyPhone}
                      </p>
                    )}
                    {company.companyEmail && (
                      <p className="text-sm text-gray-600">{company.companyEmail}</p>
                    )}
                  </div>
                  {company.companyLogo && (
                    <img
                      src={company.companyLogo}
                      alt="Logo Preview"
                      className="w-12 h-12 object-contain"
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>


      <Card>
        <CardHeader>
          <CardTitle>Invoice Settings</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">

          <div>
            <Label>Due Days</Label>
            <Input
              type="number"
              value={settings.invoiceDueDays}
              onChange={(e) =>
                setSettings({ ...settings, invoiceDueDays: parseInt(e.target.value) })
              }
            />
          </div>


          <div>
            <Label>Invoice Footer</Label>
            <Textarea
              rows={3}
              value={settings.invoiceFooterNote}
              onChange={(e) =>
                setSettings({ ...settings, invoiceFooterNote: e.target.value })
              }
            />
          </div>


        </CardContent>
      </Card>

      {/* Security Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Security & Access
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="maintenanceMode">Maintenance Mode</Label>
            <Switch
              id="maintenanceMode"
              checked={settings.maintenanceMode}
              onCheckedChange={(checked) => setSettings({ ...settings, maintenanceMode: checked })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="newRegistrations">Allow New Registrations</Label>
            <Switch
              id="newRegistrations"
              checked={settings.newRegistrations}
              onCheckedChange={(checked) => setSettings({ ...settings, newRegistrations: checked })}
            />
          </div>
          <div>
            <Label htmlFor="maxLabs">Max Labs Per Account</Label>
            <Input
              id="maxLabs"
              type="number"
              value={settings.maxLabsPerAccount}
              onChange={(e) => setSettings({ ...settings, maxLabsPerAccount: parseInt(e.target.value) })}
            />
          </div>
          <div>
            <Label htmlFor="trialDays">Trial Period (Days)</Label>
            <Input
              id="trialDays"
              type="number"
              value={settings.trialPeriodDays}
              onChange={(e) => setSettings({ ...settings, trialPeriodDays: parseInt(e.target.value) })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notification Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="emailNotifications">Email Notifications</Label>
            <Switch
              id="emailNotifications"
              checked={settings.emailNotifications}
              onCheckedChange={(checked) => setSettings({ ...settings, emailNotifications: checked })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="smsNotifications">SMS Notifications</Label>
            <Switch
              id="smsNotifications"
              checked={settings.smsNotifications}
              onCheckedChange={(checked) => setSettings({ ...settings, smsNotifications: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Platform Branding */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Platform Branding
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Platform Logo</Label>
            <div className="mt-2 flex items-center gap-4">
              <div className="w-16 h-16 bg-[#0A2463] rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">LF</span>
              </div>
              <Button variant="outline" className="gap-2">
                <Upload className="h-4 w-4" />
                Upload New Logo
              </Button>
            </div>
          </div>
          <div>
            <Label>Primary Color</Label>
            <div className="mt-2 flex items-center gap-4">
              <div className="w-12 h-12 bg-[#0A2463] rounded border"></div>
              <Input value="#0A2463" className="w-32" />
            </div>
          </div>
        </CardContent>
      </Card>
      {/* </div> */}

      {/* System Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            System Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <Label>Platform Version</Label>
              <p className="text-lg font-medium">v2.1.0</p>
            </div>
            <div>
              <Label>Database Status</Label>
              <p className="text-lg font-medium text-green-600">Healthy</p>
            </div>
            <div>
              <Label>Last Backup</Label>
              <p className="text-lg font-medium">2024-06-10 03:00 AM</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div >

  );
}
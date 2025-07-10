import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Settings,
  Globe,
  Shield,
  Database,
  Bell,
  Palette,
  Save,
  Upload
} from "lucide-react";

export default function SuperAdminSettings() {
  const [settings, setSettings] = useState({
    platformName: "LabFlow",
    supportEmail: "support@labflow.com",
    maintenanceMode: false,
    newRegistrations: true,
    emailNotifications: true,
    smsNotifications: false,
    platformMessage: "",
    maxLabsPerAccount: 1,
    trialPeriodDays: 14
  });

  const handleSave = () => {
    console.log("Saving settings:", settings);
  };

  return (
    <DashboardLayout>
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* General Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                General Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="platformName">Platform Name</Label>
                <Input
                  id="platformName"
                  value={settings.platformName}
                  onChange={(e) => setSettings({...settings, platformName: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="supportEmail">Support Email</Label>
                <Input
                  id="supportEmail"
                  type="email"
                  value={settings.supportEmail}
                  onChange={(e) => setSettings({...settings, supportEmail: e.target.value})}
                />
              </div>
              <div>
                <Label htmlFor="platformMessage">Platform Message (Optional)</Label>
                <Textarea
                  id="platformMessage"
                  value={settings.platformMessage}
                  onChange={(e) => setSettings({...settings, platformMessage: e.target.value})}
                  placeholder="Global message shown to all users"
                  rows={3}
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
                  onCheckedChange={(checked) => setSettings({...settings, maintenanceMode: checked})}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="newRegistrations">Allow New Registrations</Label>
                <Switch
                  id="newRegistrations"
                  checked={settings.newRegistrations}
                  onCheckedChange={(checked) => setSettings({...settings, newRegistrations: checked})}
                />
              </div>
              <div>
                <Label htmlFor="maxLabs">Max Labs Per Account</Label>
                <Input
                  id="maxLabs"
                  type="number"
                  value={settings.maxLabsPerAccount}
                  onChange={(e) => setSettings({...settings, maxLabsPerAccount: parseInt(e.target.value)})}
                />
              </div>
              <div>
                <Label htmlFor="trialDays">Trial Period (Days)</Label>
                <Input
                  id="trialDays"
                  type="number"
                  value={settings.trialPeriodDays}
                  onChange={(e) => setSettings({...settings, trialPeriodDays: parseInt(e.target.value)})}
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
                  onCheckedChange={(checked) => setSettings({...settings, emailNotifications: checked})}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="smsNotifications">SMS Notifications</Label>
                <Switch
                  id="smsNotifications"
                  checked={settings.smsNotifications}
                  onCheckedChange={(checked) => setSettings({...settings, smsNotifications: checked})}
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
        </div>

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
      </div>
    </DashboardLayout>
  );
}
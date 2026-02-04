import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { useTheme } from "@/contexts/ThemeContext";
import { apiClient } from "@/lib/api";
import { Navigate } from "react-router-dom";
import LoadingScreen from "@/components/LoadingScreen";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save } from "lucide-react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectItem,
  SelectContent,
} from "@/components/ui/select";

interface UserProfile {
  name: string;
  email: string;
  mobile?: string;
  jobTitle?: string;
  department?: string;
  themePreference: "light" | "dark" | "system";
}

export default function Profile() {
  const { user, hydrated, setUser } = useAuth();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  const [formData, setFormData] = useState<UserProfile>({
    name: "",
    email: "",
    mobile: "",
    jobTitle: "",
    department: "",
    themePreference: "system",
  });

  const [saving, setSaving] = useState(false);

  /* ----------------------------------------
     1️⃣ Hydration & auth safety
  ---------------------------------------- */
  if (!hydrated) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;

  /* ----------------------------------------
     2️⃣ Initialize form from AuthContext ONCE
     FIXED: Added dependency array to prevent infinite loop
  ---------------------------------------- */
  useEffect(() => {
    if (!user) return;

    // Get extended user data from AuthContext
    const extendedUser = user as any;

    setFormData({
      name: user.name,
      email: user.email,
      mobile: extendedUser.mobile || "",
      jobTitle: extendedUser.jobTitle || "",
      department: extendedUser.department || "",
      themePreference: user.themePreference || "system",
    });

    // Sync ThemeContext with user preference
    if (user.themePreference && user.themePreference !== theme) {
      setTheme(user.themePreference);
    }
  }, [user]); // FIX: Only run when user changes

  /* ----------------------------------------
     3️⃣ Handlers
  ---------------------------------------- */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleThemeChange = (value: "light" | "dark" | "system") => {
    setFormData(prev => ({ ...prev, themePreference: value }));
    setTheme(value); // ThemeContext will handle localStorage
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);

      const payload = {
        name: formData.name,
        mobile: formData.mobile,
        jobTitle: formData.jobTitle,
        department: formData.department,
        themePreference: formData.themePreference,
      };

      await apiClient.patch("/users/me", payload);

      // Update AuthContext user
      if (setUser) {
        setUser(prev => prev ? { ...prev, ...payload } : null);
      }

      toast({
        title: "✅ Profile updated",
        description: "Your changes have been saved successfully.",
      });
    } catch (err: any) {
      console.error("Profile update error:", err);
      toast({
        title: "❌ Update failed",
        description: err.response?.data?.message || "Unable to save changes.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  /* ----------------------------------------
     4️⃣ Role display helper
  ---------------------------------------- */
  const getRoleDisplayName = () => {
    if (!user?.role) return "User";

    const roleName = typeof user.role === "string"
      ? user.role
      : (user.role as any)?.name || user.role;

    const roleMap: Record<string, string> = {
      receptionist: "Receptionist",
      technician: "Lab Technician",
      manager: "Lab Manager",
      owner: "Lab Owner",
      finance: "Finance Officer",
      labDoctor: "Lab Doctor",
      commissionDoctor: "Commission Doctor",
    };

    return roleMap[roleName?.toLowerCase()] || roleName || "User";
  };

  /* ----------------------------------------
     5️⃣ UI
  ---------------------------------------- */
  return (
    <div className="container max-w-4xl mx-auto p-4 md:p-6 animate-fade-in">
      <h1 className="text-3xl font-bold mb-6">My Profile</h1>

      <Card>
        <CardHeader>
          <CardTitle>Personal Information</CardTitle>
          <CardDescription>
            Update your personal details and preferences
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Your full name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  value={formData.email}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">
                  Email cannot be changed
                </p>
              </div>
            </div>

            {/* Contact Info */}
            <div className="space-y-2">
              <Label htmlFor="mobile">Phone Number</Label>
              <Input
                id="mobile"
                name="mobile"
                value={formData.mobile}
                onChange={handleChange}
                placeholder="+92 300 1234567"
              />
            </div>

            {/* Role (read-only) */}
            <div className="space-y-2">
              <Label>Role</Label>
              <Input
                value={getRoleDisplayName()}
                disabled
                className="bg-muted"
              />
            </div>

            {/* Job Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="jobTitle">Job Title</Label>
                <Input
                  id="jobTitle"
                  name="jobTitle"
                  value={formData.jobTitle}
                  onChange={handleChange}
                  placeholder="e.g., Senior Technician"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  placeholder="e.g., Pathology"
                />
              </div>
            </div>

            {/* Theme Preference */}
            <div className="space-y-2">
              <Label>Theme Preference</Label>
              <Select
                value={formData.themePreference}
                onValueChange={handleThemeChange}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="system">System Default</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Current active theme: <strong className="capitalize">{theme}</strong>
              </p>
            </div>

            {/* Submit Button */}
            <div className="pt-4">
              <Button type="submit" disabled={saving} className="w-full md:w-auto">
                <Save className="mr-2 h-4 w-4" />
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { useTheme } from "@/contexts/ThemeContext";
import { useLabFormat } from "@/hooks/useLabFormat";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectItem,
  SelectContent,
} from "@/components/ui/select";
import { apiClient } from "@/lib/api";

export default function Profile() {
  const { user, hydrated, setUser } = useAuth();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const { refresh } = useLabFormat();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
    jobTitle: "",
    department: "",
    themePreference: "system",
  });

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("labflow_token");
        const res = await apiClient.get("/users/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = res.data;

        // ✅ Pehle localStorage se theme lein, phir server se
        const localStorageTheme = localStorage.getItem("labflow-theme") as "light" | "dark" | "system";
        const serverTheme = data.themePreference;
        const finalTheme = localStorageTheme || serverTheme || "system";

        setFormData({
          name: data.name || "",
          email: data.email || "",
          mobile: data.mobile || "",
          jobTitle: data.jobTitle || "",
          department: data.department || "",
          themePreference: finalTheme,
        });

        // ✅ ThemeContext ko bhi update karein
        if (finalTheme !== theme) {
          setTheme(finalTheme);
        }

      } catch (err) {
        toast({
          title: "Error",
          description: "Failed to load profile",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (hydrated) {
      fetchProfile();
    }
  }, [hydrated]);

  // ✅ Form data aur current theme sync karein
  useEffect(() => {
    if (theme && formData.themePreference !== theme) {
      setFormData(prev => ({
        ...prev,
        themePreference: theme,
      }));
    }
  }, [theme]);

  if (!hydrated || isLoading) return <div>Loading...</div>;
  if (!user) return <div>Not logged in.</div>;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updateData = {
        name: formData.name,
        mobile: formData.mobile,
        jobTitle: formData.jobTitle,
        department: formData.department,
        themePreference: formData.themePreference,
      };

      // ✅ Server mein save karein
      await apiClient.patch("/users/me", updateData);

      // ✅ User context update karein
      if (setUser) {
        setUser(prev => prev ? { ...prev, ...updateData } : prev);
      }

      // ✅ LocalStorage mein theme save karein (important!)
      localStorage.setItem("labflow-theme", formData.themePreference);

      toast({
        title: "Profile updated",
        description: "Changes saved successfully."
      });

      refresh();
    } catch (err) {
      toast({
        title: "Update failed",
        variant: "destructive",
        description: "Unable to save changes."
      });
    }
  };

  const handleThemeChange = (val: string) => {
    const themeValue = val as "light" | "dark" | "system";
    
    // ✅ Dono jagah save karein
    setFormData((prev) => ({ ...prev, themePreference: themeValue }));
    setTheme(themeValue); // ✅ Ye automatically localStorage mein save karega
  };

  const getRoleName = (role: string) => {
    switch (role) {
      case "receptionist": return "Receptionist";
      case "technician": return "Lab Technician";
      case "manager": return "Lab Manager";
      case "owner": return "Lab Owner";
      default: return role;
    }
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-3xl font-bold mb-6 dark:text-white">My Profile</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2 dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="dark:text-white">Personal Information</CardTitle>
            <CardDescription className="dark:text-gray-400">
              Update your personal details
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="dark:text-gray-300">Full Name</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className="dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="dark:text-gray-300">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    readOnly
                    className="dark:bg-gray-700 dark:border-gray-600 dark:text-gray-400"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="mobile" className="dark:text-gray-300">Phone Number</Label>
                <Input
                  id="mobile"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                  className="dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role" className="dark:text-gray-300">Role</Label>
                <Input
                  id="role"
                  value={getRoleName(typeof user?.role === "string" ? user.role : user?.role?.name || "")}
                  readOnly
                  className="dark:bg-gray-700 dark:border-gray-600 dark:text-gray-400"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="jobTitle" className="dark:text-gray-300">Job Title</Label>
                  <Input
                    id="jobTitle"
                    name="jobTitle"
                    value={formData.jobTitle}
                    onChange={handleChange}
                    placeholder="Your position"
                    className="dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department" className="dark:text-gray-300">Department</Label>
                  <Input
                    id="department"
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    placeholder="Your department"
                    className="dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="dark:text-gray-300">Theme Preference</Label>
                <Select
                  value={formData.themePreference}
                  onValueChange={handleThemeChange}
                >
                  <SelectTrigger className="dark:bg-gray-700 dark:border-gray-600 dark:text-white">
                    <SelectValue placeholder="Select Theme" />
                  </SelectTrigger>
                  <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                    <SelectItem value="light" className="dark:text-gray-300 dark:focus:bg-gray-700">Light</SelectItem>
                    <SelectItem value="dark" className="dark:text-gray-300 dark:focus:bg-gray-700">Dark</SelectItem>
                    <SelectItem value="system" className="dark:text-gray-300 dark:focus:bg-gray-700">System Default</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Current theme: <strong>{theme}</strong>
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500">
                  Theme preference is saved in your browser
                </p>
              </div>

              <Button type="submit" className="mt-4">
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
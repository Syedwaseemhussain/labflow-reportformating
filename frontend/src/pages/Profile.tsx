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
  const { user, hydrated } = useAuth();
  const { toast } = useToast();
  const { setTheme } = useTheme();
  const { refresh } = useLabFormat();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
    jobTitle: "",
    department: "",
    themePreference: "system",
  });


   {/*useEffect(() => {
       if (user) {
        setFormData({
          name: user.name || "",
          email: user.email || "",
          mobile: user.mobile || "",
          jobTitle: user.jobTitle || "",
          department: user.department || "",
          themePreference: user.themePreference || "system",
        });
      }
    }, [user]);*/}



    useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("labflow_token"); // or use from useAuth()

        const res = await apiClient.get("/users/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const data = res.data;
        setFormData({
          name: data.name || "",
          email: data.email || "",
          mobile: data.mobile || "",
          jobTitle: data.jobTitle || "",
          department: data.department || "",
          themePreference: data.themePreference || "system",
        });
      } catch (err) {
        toast({ title: "Error", description: "Failed to load profile" });
      }
    };


    fetchProfile();
  }, []);

  if (!hydrated) return <div>Loading...</div>;
      if (!user) return <div>Not logged in.</div>;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.patch("/users/me", {
        name: formData.name,
        mobile: formData.mobile,
        //jobTitle: formData.jobTitle,
        //department: formData.department,
        themePreference: formData.themePreference,
      });
      toast({ title: "Profile updated", description: "Changes saved." });
      refresh();
    } catch (err) {
      toast({ title: "Update failed", variant: "destructive", description: "Unable to save changes." });
    }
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
      <h1 className="text-3xl font-bold mb-6">My Profile</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2">
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>Update your personal details</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    readOnly

                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="mobile">Phone Number</Label>
                <Input
                  id="mobile"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Input
                  id="role"
                  value={getRoleName(typeof user?.role === "string" ? user.role : user?.role?.name || "")}

                  readOnly

                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="jobTitle">Job Title</Label>
                  <Input
                    id="jobTitle"
                    name="jobTitle"
                    value={formData.jobTitle}
                    onChange={handleChange}
                    placeholder="Your position"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input
                    id="department"
                    name="department"
                    value={formData.department}
                    onChange={handleChange}
                    placeholder="Your department"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Theme Preference</Label>
                <Select
                  value={formData.themePreference}
                  onValueChange={(val) => {
                    setFormData((prev) => ({ ...prev, themePreference: val }));
                    setTheme(val);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Theme" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="light">Light</SelectItem>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="system">System Default</SelectItem>
                  </SelectContent>
                </Select>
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

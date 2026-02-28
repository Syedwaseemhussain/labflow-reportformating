import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";

export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [labName, setLabName] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<string[]>([]);


  const toggleDepartment = (dept: string, checked: boolean) => {
    const updated = checked
      ? [...departments, dept]
      : departments.filter((d) => d !== dept);
    setDepartments(updated);
  };


  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await apiClient.post("/users/signup", {
        name,
        email,
        password,
        mobile,
        labName,
        departments,
      });

      const user = response.data.user;

      localStorage.setItem("labflow_user", JSON.stringify(user));

      toast({
        title: "Signup successful",
        description: `Welcome ${user.name}! Your account has been created.`,
      });

      navigate("/verify-email", { state: { email } });

    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Signup failed",
        description: error?.response?.data?.message || "Something went wrong. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-lab-lightBlue bg-opacity-40 px-4 py-10">
      <div className="w-full max-w-md">
        <Card className="border-2 shadow-lg">
          <form onSubmit={handleSignup}>
            <CardHeader className="space-y-2 text-center">
              {/* Icon inside card */}
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-lab-blue">
                <Activity className="h-6 w-6 text-white" />
              </div>
              <CardTitle className="text-2xl font-bold">LabFlow Signup</CardTitle>
              <CardDescription className="px-6">
                Create your account to register your lab and get started.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile Number</Label>
                <Input
                  id="mobile"
                  type="tel"
                  placeholder="03XX-XXXXXXX"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="labName">Lab Name</Label>
                <Input
                  id="labName"
                  type="text"
                  placeholder="ABC Diagnostics Lab"
                  value={labName}
                  onChange={(e) => setLabName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="******"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label>Departments</Label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={departments.includes("Pathology")}
                      onChange={(e) => toggleDepartment("Pathology", e.target.checked)}
                    />
                    <span>Pathology</span>
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={departments.includes("Radiology")}
                      onChange={(e) => toggleDepartment("Radiology", e.target.checked)}
                    />
                    <span>Radiology</span>
                  </label>
                </div>
              </div>

            </CardContent>

            <CardFooter className="flex flex-col space-y-4">
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Creating account..." : "Sign Up"}
              </Button>
              <p className="text-sm text-muted-foreground text-center">
                Already have an account?{" "}
                <Link to="/login" className="text-lab-blue hover:underline">
                  Log In
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}

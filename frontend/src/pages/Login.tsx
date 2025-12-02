import { useEffect, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";

export default function Login() {
  const [identifier, setIdentifier] = useState(""); // email or patientId
  const [password, setPassword] = useState("");
  const [labId, setLabId] = useState(""); // needed only for patient login
  const [isLoading, setIsLoading] = useState(false);

  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser, setToken } = useAuth();

  // 🔁 Prefill from QR link
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    setIdentifier(query.get("pid") || "");
    setPassword(query.get("pwd") || "");
    setLabId(query.get("lab") || "");
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const isPatientLogin = !identifier.includes("@");

      const payload = isPatientLogin
        ? { patientId: identifier, password, labId }
        : { email: identifier, password };

      console.log("Sending login request with payload:", payload);

      const response = await apiClient.post("/auth/login", payload);
      console.log("Login API Response:", response.data);

      const { accessToken, refreshToken, user: rawUser } = response.data || {};
      
      console.log("Raw User Object from API:", rawUser);
      console.log("Raw User Keys:", rawUser ? Object.keys(rawUser) : "No user");

      if (accessToken && refreshToken && rawUser) {
        const normalizedUser = {
          ...rawUser,
          role: typeof rawUser.role === "object"
            ? rawUser.role
            : { name: rawUser.role, permissions: [] },
        };
        if (normalizedUser.role.name === "superadmin" &&
          normalizedUser.role.permissions.length === 0) {
          normalizedUser.role.permissions = ["super_admin_access"];
        }

        localStorage.setItem("labflow_accessToken", accessToken);
        localStorage.setItem("labflow_refreshToken", refreshToken);
        setUser(normalizedUser);
        setToken(accessToken);

        toast({
          title: "Login successful",
          description: `Welcome ${rawUser.name}!`,
        });

        // Redirect based on role
        if (
          normalizedUser.role.name.toLowerCase() === "superadmin" ||
          normalizedUser.permissions?.includes("super_admin_access")
        ) {
          navigate("/super-admin/dashboard");
        } else {
          navigate("/dashboard");
        }


      } else {
        toast({
          variant: "destructive",
          title: "Login failed",
          description: "Unexpected response from server.",
        });
      }
    } catch (err: any) {
      const isUnverified =
        err?.response?.data?.isEmailVerified === false ||
        err?.response?.data?.message?.toLowerCase()?.includes("not verified");

      if (isUnverified) {
        localStorage.setItem("pendingVerifyEmail", identifier);
        toast({
          title: "Verify your email",
          description: "Please check your email and enter the OTP to verify your account.",
          variant: "default",
        });
        navigate("/verify-email");
        return;
      }

      toast({
        variant: "destructive",
        title: "Login failed",
        description: err?.response?.data?.message || "Invalid credentials or server error.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-lab-lightBlue bg-opacity-40">
      <div className="w-full max-w-md px-4">
        <Card className="border shadow-md bg-card text-foreground">
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-lab-blue">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <CardTitle className="text-2xl font-bold">LabFlow³⁶⁰</CardTitle>
            <CardDescription className="px-6">
              Sign in to access your dashboard.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleLogin}>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="identifier">Email</Label>
                <Input
                  id="identifier"
                  type="text"
                  placeholder="email@lab.com "
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link to="/forgot-password" className="text-xs text-lab-blue hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </CardContent>

            <CardFooter className="flex flex-col space-y-4">
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign In"}
              </Button>

              {/* <p className="text-sm text-muted-foreground text-center">
                Don't have an account?{" "}
                <Link to="/signup" className="text-lab-blue hover:underline">
                  Create an account
                </Link>
              </p> */}
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}

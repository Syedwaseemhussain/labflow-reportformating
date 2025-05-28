import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUser } from "@/contexts/UserContext";
import { useAuth } from "@/contexts/AuthContext"; // ✅ Get lab info and token
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import {apiClient} from "@/lib/api";


export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const { setUser, setToken } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await apiClient.post("/auth/login", {
        email,
        password,
      });

      const { access_token, refresh_token, user: rawUser } = response.data || {};

      if (access_token && refresh_token && rawUser) {
        const normalizedUser = {
          ...rawUser,
          role: typeof rawUser.role === "object"
            ? rawUser.role
            : { name: rawUser.role, permissions: [] }, // fallback
        };
        localStorage.setItem("labflow_token", access_token);
        localStorage.setItem("refresh_token", refresh_token);
        setUser(normalizedUser);
        setToken(access_token);

        toast({
          title: "Login successful",
          description: `Welcome ${rawUser.name}!`,
        });

        navigate("/dashboard");
      } else {
        toast({
          variant: "destructive",
          title: "Login failed",
          description: "Unexpected response from server.",
        });
      }
    } catch (err: any) {
        // Check for email not verified error from backend
         const isUnverified = err?.response?.data?.isEmailVerified === false
            || err?.response?.data?.message?.toLowerCase()?.includes('not verified');
          if (isUnverified) {
            localStorage.setItem("pendingVerifyEmail", email);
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
             description:
               err?.response?.data?.message || "Invalid credentials or server error.",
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
            <CardTitle className="text-2xl font-bold">LabFlow</CardTitle>
            <CardDescription className="px-6">
              Sign in to access your lab management dashboard. <br />

            </CardDescription>
          </CardHeader>

          <form onSubmit={handleLogin}>
            <CardContent className="space-y-4">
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

              <p className="text-sm text-muted-foreground text-center">
                Don't have an account?{" "}
                <Link to="/signup" className="text-lab-blue hover:underline">
                  Create an account
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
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

export default function ForgetPassword() {
  const [labId, setLabId] = useState("");
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSendOtp = async () => {
    setLoading(true);
    try {
      await apiClient.post("/users/request-password-reset", { email });
      toast({ title: "OTP sent to your email." });
      setStep(2);
    } catch (err: any) {
      toast({
        title: "Failed to send OTP",
        description: err?.response?.data?.message || "Try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setLoading(true);
    try {
      await apiClient.post("/users/verify-password-reset-otp", { email, otp });
      //console.log("Sending to server:", { email, otp });

      toast({ title: "OTP verified. Set your new password." });
      setStep(3);
    } catch (err: any) {
      toast({
        title: "OTP verification failed",
        description: err?.response?.data?.message || "Invalid OTP.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      await apiClient.post("/users/reset-password", {
        email,
        otp,
        newPassword,
      });
      toast({ title: "Password reset successful. Please login." });
      navigate("/login");
    } catch (err: any) {
      toast({
        title: "Reset failed",
        description: err?.response?.data?.message || "Try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center bg-lab-lightBlue bg-opacity-40 px-4">
      <div className="w-full max-w-md">
        <Card className="border-2 shadow-lg">
          <CardHeader className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-lab-blue">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <CardTitle className="text-xl font-bold">Forgot Password</CardTitle>
            <CardDescription>
              {step === 1 && "Enter your registered email to receive an OTP"}
              {step === 2 && "Enter the OTP sent to your email"}
              {step === 3 && "Set a new password to regain access"}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {step === 1 && (
              <>
                <Label>Email</Label>
                <Input
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </>
            )}

            {step === 2 && (
              <>
                <Label>OTP</Label>
                <Input
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
              </>
            )}

            {step === 3 && (
              <>
                <div className="space-y-2">
                  <Label>New Password</Label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Confirm Password</Label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </>
            )}
          </CardContent>

          <CardFooter>
            <Button
              onClick={
                step === 1
                  ? handleSendOtp
                  : step === 2
                    ? handleVerifyOtp
                    : handleResetPassword
              }
              className="w-full"
              disabled={loading}
            >
              {loading
                ? "Processing..."
                : step === 1
                  ? "Send OTP"
                  : step === 2
                    ? "Verify OTP"
                    : "Reset Password"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

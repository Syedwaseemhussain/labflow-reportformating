import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";


export default function VerifyEmail() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const email = state?.email;

  const handleVerify = async () => {
    try {

      const res = await apiClient.post("/users/verify-otp", {
        email,
        otp,
      });

      toast({ title: "✅ Email verified. You may now login." });

      // Redirect to login after delay
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (error: any) {
      toast({
        title: "Invalid or expired OTP",
        variant: "destructive",
      });
    }
  };


  const handleResend = async () => {
    if (!email) return;

    try {
      setResending(true);

      await apiClient.post("/users/send-otp", { email });
      toast({ title: "📩 OTP resent to your email" });
    } catch (err: any) {
      toast({
        title: "Failed to resend",
        description: err.response?.data?.message || "Try again later",
        variant: "destructive",
      });
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-slate-50 p-4">
      <Card className="w-full max-w-md border shadow-md">
        <CardHeader className="text-center">
          <CardTitle>Email Verification</CardTitle>
          <CardDescription>
            Please enter the 6-digit OTP sent to <strong>{email}</strong>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            placeholder="Enter 6-digit OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            maxLength={6}
            required
          />
          <Button
            onClick={handleVerify}
            disabled={loading || otp.length !== 6}
            className="w-full"
          >
            {loading ? "Verifying..." : "Verify Email"}
          </Button>
        </CardContent>
        <CardFooter className="flex flex-col gap-2 text-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResend}
            disabled={resending}
          >
            {resending ? "Resending..." : "Resend OTP"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

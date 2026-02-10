import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Activity } from "lucide-react";
import { usePatientAuth } from '@/contexts/PatientAuthContext';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const PatientLogin: React.FC = () => {
  const { login, patient, hydrated } = usePatientAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [patientId, setPatientId] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [autoLoginAttempted, setAutoLoginAttempted] = useState(false);


  // ✅ Login handler with proper navigation
  const handleLogin = useCallback(async (id?: string, p?: string) => {
    const loginId = id || patientId;
    const loginPin = p || pin;

    if (!loginId || !loginPin) {
      setError('Please enter both Patient ID and PIN');
      return;
    }

    setError('');
    setLoading(true);

    try {
      // ✅ Login via context
      await login(loginId, loginPin);

      // ✅ Navigate after successful login
      const redirectTo = searchParams.get("redirectTo");
      const safeRedirect =
        redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
          ? redirectTo
          : "/patient/profile";
      navigate(safeRedirect, { replace: true });

    } catch (err: any) {
      console.error("Login error:", err);

      // ✅ Better error message
      const errorMessage = err?.response?.data?.message ||
        err?.message ||
        'Invalid credentials. Please try again.';
      setError(errorMessage);

    } finally {
      setLoading(false);
    }
  }, [login, navigate, patientId, pin, searchParams]);


  // ✅ 1️⃣ CHECK IF ALREADY LOGGED IN - REDIRECT
  useEffect(() => {
    if (patient) {
      const redirectTo = searchParams.get("redirectTo");
      const safeRedirect =
        redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
          ? redirectTo
          : "/patient/profile";
      navigate(safeRedirect, { replace: true });
    }
  }, [patient, navigate, searchParams]);

  // ✅ Auto-login from QR code
  useEffect(() => {
    const urlPatientId = searchParams.get('patientId');
    const urlPin = searchParams.get('pin');

    if (urlPatientId && urlPin && !autoLoginAttempted) {
      setPatientId(urlPatientId);
      setPin(urlPin);
      handleLogin(urlPatientId, urlPin);
      setAutoLoginAttempted(true);
    }
  }, [searchParams, autoLoginAttempted, handleLogin]);

  // ✅ 2️⃣ SHOW LOADING WHILE HYDRATING
  if (!hydrated) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <Activity className="mx-auto h-12 w-12 animate-pulse text-lab-blue" />
          <p className="mt-4 text-lg">Loading...</p>
        </div>
      </div>
    );
  }

  // ✅ 3️⃣ IF ALREADY LOGGED IN, DON'T SHOW FORM
  if (patient) {
    return null;
  }

  // ✅ Loading state during auto-login
  if (loading && autoLoginAttempted) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <Activity className="mx-auto h-12 w-12 animate-pulse text-lab-blue" />
          <p className="mt-4 text-lg">Logging you in automatically...</p>
        </div>
      </div>
    );
  }

  // ✅ Login form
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
              Sign in to access your Reports.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Patient ID Input */}
            <div className="space-y-2">
              <Label htmlFor="patientId">Patient ID</Label>
              <Input
                id="patientId"
                placeholder="ASM1-PAT-3715"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                disabled={loading}
                autoComplete="username"
              />
            </div>

            {/* PIN Input */}
            <div className="space-y-2">
              <Label htmlFor="pin">PIN/Password</Label>
              <Input
                id="pin"
                type="password"
                placeholder="Enter your PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                disabled={loading}
                autoComplete="current-password"
                onKeyDown={(e) => {
                  // ✅ Submit on Enter key
                  if (e.key === 'Enter') {
                    handleLogin();
                  }
                }}
              />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col space-y-4">
            {/* Login Button */}
            <Button
              onClick={() => handleLogin()}
              disabled={loading}
              className="w-full"
            >
              {loading ? 'Logging in...' : 'Login'}
            </Button>

            {/* ✅ Better error display */}
            {error && (
              <div className="w-full p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-red-600 text-sm text-center">
                  {error}
                </p>
              </div>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default PatientLogin;

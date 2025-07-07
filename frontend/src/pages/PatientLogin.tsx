import React, { useState, useEffect } from 'react';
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

/**
 * PatientLogin Component
 *
 * Handles both:
 * 1. Auto-login from QR code (URL contains patientId and pin)
 * 2. Manual login through form submission
 */
const PatientLogin: React.FC = () => {
  // Authentication context
  const { login } = usePatientAuth();

  // Form state
  const [patientId, setPatientId] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Navigation and URL parameters
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Track if we've attempted auto-login to prevent multiple attempts
  const [autoLoginAttempted, setAutoLoginAttempted] = useState(false);

  /**
   * Effect for handling auto-login from QR code
   * Runs once on component mount
   */
  useEffect(() => {
    // Extract credentials from URL parameters
    const urlPatientId = searchParams.get('patientId');
    const urlPin = searchParams.get('pin');

    // Only attempt auto-login if:
    // 1. Credentials exist in URL
    // 2. We haven't already tried
    if (urlPatientId && urlPin && !autoLoginAttempted) {
      setPatientId(urlPatientId);
      setPin(urlPin);
      handleLogin(urlPatientId, urlPin);
      setAutoLoginAttempted(true);
    }
  }, [searchParams, autoLoginAttempted]);

  /**
   * Unified login handler
   * @param id - Patient ID (optional for manual login)
   * @param p - PIN (optional for manual login)
   */
  const handleLogin = async (id?: string, p?: string) => {
    // Use provided credentials or fallback to form state
    const loginId = id || patientId;
    const loginPin = p || pin;

    // Validate inputs
    if (!loginId || !loginPin) {
      setError('Please enter both Patient ID and PIN');
      return;
    }

    // Clear previous errors and set loading state
    setError('');
    setLoading(true);

    try {
      // Attempt login through auth context
      await login(loginId, loginPin);

      // Redirect to profile on success
      // Using replace: true to remove login URL from history
      navigate("/patient-portal/profile", { replace: true });

    } catch (err) {
      console.error("Login error", err);
      // Show user-friendly error message
      setError('Invalid credentials. Please try again.');
    } finally {
      // Reset loading state
      setLoading(false);
    }
  };

  // Show loading state during auto-login attempt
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

  // Main login form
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
              Sign in to access your Reports.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Patient ID Input */}
            <div className="space-y-2">
              <Label htmlFor="identifier">Patient ID</Label>
              <Input
                placeholder="ABC-PAT-1234"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                disabled={loading}
              />
            </div>

            {/* PIN Input */}
            <div className="space-y-2">
              <Label htmlFor="password">PIN/Password</Label>
              <Input
                type="password"
                placeholder="PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                disabled={loading}
              />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col space-y-4">
            {/* Login Button */}
            <Button
              onClick={() => handleLogin()}
              disabled={loading}
              className="mt-4 w-full"
            >
              {loading ? 'Logging in...' : 'Login'}
            </Button>

            {/* Error Message */}
            {error && (
              <p className="text-red-500 text-sm text-center">
                {error}
              </p>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  );
};

export default PatientLogin;
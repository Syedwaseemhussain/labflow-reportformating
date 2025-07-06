import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  const { login } = usePatientAuth();
  const [patientId, setPatientId] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate(); // Add this

  const handleLogin = async () => {
    setError('');
    setLoading(true);

    try {
      await login(patientId, pin);
      // Redirect after successful login
      navigate("/patient-portal/profile");

    } catch (err) {
      console.error("Login error", err);
      setError('Invalid credentials');
    } finally {
      setLoading(false);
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
                  Sign in to access your Reports.
                </CardDescription>
          </CardHeader>
        { /*<h2 className="text-xl font-semibold px-6">Patient Login</h2>*/}

        <CardContent className="space-y-4">
             <div className="space-y-2">
               <Label htmlFor="identifier">Patient Id</Label>
                 <Input
                     placeholder="ABC-PAT-1234 "
                     value={patientId}
                     onChange={(e) => setPatientId(e.target.value)}
                 />
             </div>

             <div className="space-y-2">
                 <Label htmlFor="password">Pin/Password</Label>
                        <Input
                            type="password"
                            placeholder="PIN"
                            value={pin}
                            onChange={(e) => setPin(e.target.value)}
                            className="mt-2"
                        />
             </div>
      </CardContent>
      <CardFooter className="flex flex-col space-y-4">
            <Button onClick={handleLogin} disabled={loading} className="mt-4 w-full">
                {loading ? 'Logging in...' : 'Login'}
            </Button>
      </CardFooter>
      {error && <p className="text-red-500 mt-2">{error}</p>}
    </Card>
    </div>
    </div>
  );
};

export default PatientLogin;
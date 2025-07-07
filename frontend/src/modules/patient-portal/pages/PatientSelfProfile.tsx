// src/modules/patient-portal/pages/PatientSelfProfile.tsx

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Phone, Mail, MapPin, Calendar, FileText, AlertCircle } from "lucide-react";
import { usePatientAuth } from "@/contexts/PatientAuthContext";
import { patientApiClient } from "@/lib/patientApi";
import { calculateAge } from "@/lib/utils";
import { usePatientReportActions } from "@patient-portal/hooks/usePatientReportActions";
import { PatientReportItem } from "@patient-portal/components/PatientReportItem";
//import { useLabBranding } from "@/hooks/useLabBranding";

interface Patient {
  _id: string;
  fullName: string;
  gender: string;
  dateOfBirth: string;
  contactNumber?: string;
  email?: string;
  address?: string;
  patientId: string;
  bloodGroup?: string;
  createdAt: string;
  allergies?: string[];
}
interface LabBranding {
  name: string;
  logoUrl: string;
  tagline?: string;
}
export default function PatientSelfProfile() {
  const { patient, logout } = usePatientAuth();
  const [profile, setProfile] = useState<Patient | null>(null);
  const [labBranding, setLabBranding] = useState<LabBranding | null>(null);
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState<any[]>([]);
  const { handleReportAction } = usePatientReportActions();
 // const { branding } = useLabBranding() || { branding: { logoUrl: "", name: "" } };
  const navigate = useNavigate();


//----------------------- Lab & Patient Profile-----------------------------
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        if (!patient?.token) return;
        const res = await patientApiClient.get(`/patients/self`, {
          headers: { Authorization: `Bearer ${patient.token}` },
        });
        setProfile(res.data);
        // 2. Fetch lab branding after patient profile is loaded
            if (res.data?.labId) {
              const labRes = await patientApiClient.get(`/lab/${res.data.labId}/profile`);
              setLabBranding(labRes.data as LabBranding);
            }
      } catch {
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };
    if (patient?.patientId && patient?.token) fetchProfile();
  }, [patient]);

  //---------------------------------Reports---------------------

  useEffect(() => {
    const fetchReports = async () => {
      if (!patient?.token) return;
      try {
        const res = await patientApiClient.get(`/test-results/by-patient-self`, {
          headers: { Authorization: `Bearer ${patient.token}` },
        });
        setReports(res.data);
      } catch (error) {
        console.error("Error fetching reports", error);
      }
    };
    if (patient?.patientId && patient?.token) fetchReports();
  }, [patient]);



  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-red-50 to-rose-50 gap-4">
        <AlertCircle className="h-16 w-16 text-red-500" />
        <h1 className="text-2xl font-bold">Profile Not Found</h1>
        <Button onClick={logout}>Logout</Button>
      </div>
    );
  }

  const getInitials = (name: string) => name.split(" ").map((n) => n[0]).join("").toUpperCase();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "bg-green-100 text-green-800";
      case "pending": return "bg-yellow-100 text-yellow-800";
      case "cancelled": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-blue-50 to-indigo-100">
        {/* Static Header */}
        <header className="w-full flex items-center px-4 sm:px-8 py-4 bg-white/80 shadow sticky top-0 z-20">
          {labBranding?.logoUrl && (
            <img
              src={labBranding.logoUrl}
              alt="Lab Logo"
              className="w-12 h-12 sm:w-16 sm:h-16 object-contain rounded-full mr-3"
            />
          )}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-primary tracking-wide mr-2">
            {labBranding?.name || "Lab Name"}
          </h1>
          {/*<span className="text-lg font-bold text-indigo-600 ml-4">Patient Portal</span> */}
          <div className="flex-1" />
          <Button
            variant="outline"
            className="rounded-full"
            onClick={logout}
          >
            Logout
          </Button>
        </header>


<div className="flex-1 w-full max-w-7xl mx-auto flex flex-col lg:flex-row gap-8 px-2 sm:px-8 pt-6 pb-10 min-h-[calc(100vh-90px)]">          {/* Left: My Information */}
         <aside className="w-full lg:w-[330px] flex-shrink-0 h-full flex flex-col">
           <Card className="rounded-2xl shadow-xl bg-white/95 border-0 flex-1 flex flex-col justify-between">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-semibold text-center">
                  My Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Avatar */}
                <div className="flex flex-col items-center mb-6">
                  <Avatar className="h-24 w-24 mb-4 shadow-lg ring-4 ring-indigo-100 bg-primary/10">
                    <AvatarFallback className="text-3xl bg-primary text-white">
                      {getInitials(profile.fullName)}
                    </AvatarFallback>
                  </Avatar>
                  <h2 className="text-xl font-bold">{profile.fullName}</h2>
                  <p className="text-xs text-muted-foreground mb-1 tracking-wide">
                    Patient ID: <span className="font-medium">{profile.patientId}</span>
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
                    <Badge variant="outline" className="bg-slate-100">
                      {profile.gender ? profile.gender.charAt(0).toUpperCase() + profile.gender.slice(1) : "-"}
                    </Badge>
                    <Badge variant="outline" className="bg-slate-100">{calculateAge(profile.dateOfBirth)} yrs</Badge>
                    <Badge variant="secondary">{profile.bloodGroup || "N/A"}</Badge>
                  </div>
                </div>
                <Separator className="my-4" />
                <div className="space-y-4">
                  <div className="flex items-start gap-2">
                    <Phone className="h-5 w-5 text-indigo-400" />
                    <div>
                      <div className="text-xs font-medium text-slate-500">Contact</div>
                      <div className="text-sm">{profile.contactNumber || "N/A"}</div>
                    </div>
                  </div>
                  {profile.email && (
                    <div className="flex items-start gap-2">
                      <Mail className="h-5 w-5 text-indigo-400" />
                      <div>
                        <div className="text-xs font-medium text-slate-500">Email</div>
                        <div className="text-sm">{profile.email}</div>
                      </div>
                    </div>
                  )}
                  <div className="flex items-start gap-2">
                    <MapPin className="h-5 w-5 text-indigo-400" />
                    <div>
                      <div className="text-xs font-medium text-slate-500">Address</div>
                      <div className="text-sm">{profile.address || "Not provided"}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Calendar className="h-5 w-5 text-indigo-400" />
                    <div>
                      <div className="text-xs font-medium text-slate-500">Registration Date</div>
                      <div className="text-sm">{new Date(profile.createdAt).toLocaleDateString()}</div>
                    </div>
                  </div>
                </div>
                {profile.allergies?.length > 0 && (
                  <>
                    <Separator className="my-4" />
                    <h3 className="text-xs font-semibold mb-2 text-rose-500">Allergies</h3>
                    <div className="flex flex-wrap gap-2">
                      {profile.allergies.map((a, i) => (
                        <Badge key={i} variant="destructive">{a}</Badge>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </aside>

          {/* Right: Test Reports */}
          <main className="flex-1 flex flex-col min-w-0">
            <Tabs defaultValue="tests" className="w-full">
              <TabsList className="grid w-full grid-cols-1 bg-white/70 border rounded-xl mb-2 shadow">
                <TabsTrigger value="tests" className="font-semibold text-base">Test Reports</TabsTrigger>
                {/* <TabsTrigger value="history">Medical History</TabsTrigger> */}
              </TabsList>
              <TabsContent value="tests" className="w-full">
                <Card className="rounded-xl shadow-md border-0 bg-white/95">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Test Reports</CardTitle>
                    <CardDescription>View your lab reports and status.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {reports.length > 0 ? (
                      <div className="space-y-4">
                        {reports.map((report, idx) => (
                          <PatientReportItem
                            key={report._id}
                            report={report}
                            isSelected={false}
                            onToggleSelection={() => {}}
                            onAction={handleReportAction}
                            index={idx}
                            getStatusColor={getStatusColor}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 gap-2">
                        <FileText className="h-12 w-12 mx-auto text-indigo-200" />
                        <p className="mt-1 text-base text-muted-foreground font-medium">No test reports yet.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </main>

        {/* Logout floating on mobile, sticky top-right on desktop
        <button
          onClick={logout}
          className="fixed top-6 right-6 z-50 bg-white/90 border border-primary text-primary font-semibold px-5 py-2 rounded-full shadow hover:bg-primary hover:text-white transition hidden md:block"
        >
          Logout
        </button>*/}
      </div>
      </div>
    );
  }

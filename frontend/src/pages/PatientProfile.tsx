import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  FileText,
  Activity,
  Clock,
  AlertCircle,
  ChevronLeft,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent } from "@/components/ui/dialog";

import PatientTestSummary from "./PatientTestSummary";
import { apiClient } from "@/lib/api";
import { useErrorToast } from "@/components/ui/use-toast";
import { calculateAge } from "@/lib/utils";
import { ReportItem } from "@/components/reports/ReportItem";
import { useReportActions } from "@/hooks/useReportActions";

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
  allTests?: any[];
  medicalHistory?: any[];
  doctorReferrals?: any[];
}

export default function PatientProfile() {

  const { patientId } = useParams<{ patientId: string }>();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [testReports, setTestReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isTestDialogOpen, setIsTestDialogOpen] = useState(false);
  const navigate = useNavigate();
  const { showError } = useErrorToast();
  const { handleReportAction } = useReportActions();

  const fetchPatient = async () => {
    try {
      const res = await apiClient.get(`/patients/by-patient-id/${patientId}`);
      const data = res.data;

      const formattedPatient: Patient = {
        ...data,
        age: calculateAge(data.dateOfBirth),
        allTests: data.allTests || [],
        medicalHistory: data.medicalHistory || [],
        doctorReferrals: data.doctorReferrals || [],
      };

      setPatient(formattedPatient);
    } catch (error) {
      showError("Error loading patient", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPatientReports = async () => {
    try {
      const res = await apiClient.get(`/test-results/by-patient/${patient._id}`);
      const patientReports = res.data;
      setTestReports(patientReports);
          } catch (err) {
      showError("Error loading reports", err);
    }
  };



  useEffect(() => {
    if (patientId) {
      fetchPatient();
      }
  }, [patientId]);


  useEffect(() => {
    if (patient && patient._id) {
      fetchPatientReports(patient._id); // always use _id
    }
  }, [patient]);





  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <AlertCircle className="h-16 w-16 text-red-500" />
        <h1 className="text-2xl font-bold">Patient Not Found</h1>
        <p className="text-muted-foreground">
          The patient you're looking for doesn't exist or has been removed.
        </p>
        <Button onClick={() => navigate("/patients")}>
          <ChevronLeft className="mr-2 h-4 w-4" />
          Back to Patients
        </Button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in max-w-6xl mx-auto">
      <div className="mb-6">
        <Button variant="outline" onClick={() => navigate("/patients")}>
          <ChevronLeft className="mr-2 h-4 w-4" />
          Back to Patients
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Info Card */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle>Patient Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center mb-6">
              <Avatar className="h-24 w-24 mb-4">
                <AvatarFallback className="text-xl bg-primary text-primary-foreground">
                  {getInitials(patient.fullName)}
                </AvatarFallback>
              </Avatar>
              <h2 className="text-xl font-bold">{patient.fullName}</h2>
              <p className="text-sm text-muted-foreground">Patient ID: {patient.patientId}</p>
              <div className="flex items-center mt-2">
                <Badge variant="outline">
                {patient?.gender
                                  ? patient.gender.charAt(0).toUpperCase() +
                                    patient.gender.slice(1)
                                  : "-"}
                </Badge>
                <Separator orientation="vertical" className="mx-2 h-4" />
                <Badge variant="outline">{calculateAge(patient.dateOfBirth)} </Badge>
                <Separator orientation="vertical" className="mx-2 h-4" />
                <Badge variant="secondary">{patient.bloodGroup || "N/A"}</Badge>
              </div>
            </div>

            <Separator className="my-4" />

            <div className="space-y-4">
              <div className="flex items-start">
                <Phone className="h-5 w-5 mr-3 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Contact</p>
                  <p className="text-sm">{patient.contactNumber || "N/A"}</p>
                </div>
              </div>

              {patient.email && (
                <div className="flex items-start">
                  <Mail className="h-5 w-5 mr-3 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Email</p>
                    <p className="text-sm">{patient.email}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start">
                <MapPin className="h-5 w-5 mr-3 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Address</p>
                  <p className="text-sm">{patient.address || "Not provided"}</p>
                </div>
              </div>

              <div className="flex items-start">
                <Calendar className="h-5 w-5 mr-3 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">Registration Date</p>
                  <p className="text-sm">{new Date(patient.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            {patient.allergies?.length > 0 && (
              <>
                <Separator className="my-4" />
                <h3 className="text-sm font-medium mb-2">Allergies</h3>
                <div className="flex flex-wrap gap-2">
                  {patient.allergies.map((a, i) => (
                    <Badge key={i} variant="destructive">
                      {a}
                    </Badge>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="tests">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="tests">Test Reports</TabsTrigger>
              <TabsTrigger value="history">Medical History</TabsTrigger>
              <TabsTrigger value="referrals">Doctor Referrals</TabsTrigger>
            </TabsList>

            <TabsContent value="tests">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-center">
                    <CardTitle>Test Reports</CardTitle>
                    <Button size="sm" onClick={() => setIsTestDialogOpen(true)}>
                      Order New Test
                    </Button>
                  </div>
                  <CardDescription>View test reports and status.</CardDescription>
                </CardHeader>
                <CardContent>
                  {testReports.length > 0 ? (
                    <div className="space-y-4">
                      {testReports.map((report, idx) => (
                        <ReportItem
                          key={report._id}
                          report={report}
                          isSelected={false} // or use selection if you add that later
                          onToggleSelection={() => {}} // no-op or implement selection logic if you need
                          onAction={handleReportAction}
                          index={idx}
                          getStatusColor={getStatusColor}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-10">
                      <FileText className="h-10 w-10 mx-auto text-muted-foreground" />
                      <p className="mt-2 text-muted-foreground">No test reports yet.</p>
                    </div>
                  )}


                </CardContent>
              </Card>

              {/* Test Dialog as before */}
              <Dialog open={isTestDialogOpen} onOpenChange={setIsTestDialogOpen}>
                <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
                  <PatientTestSummary
                    patient={patient}
                    onBack={() => setIsTestDialogOpen(false)}
                    onSuccess={() => {
                      fetchPatient();      // refresh profile data
                      fetchPatientReports(); // refresh reports!
                      setIsTestDialogOpen(false);
                    }}
                  />
                </DialogContent>
              </Dialog>
            </TabsContent>


            {/* More Tabs ... history & referrals remain the same */}
          </Tabs>
        </div>
      </div>
    </div>
  );
}

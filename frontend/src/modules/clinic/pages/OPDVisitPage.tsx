import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Save, FileText, Printer } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { VitalSignsForm } from "@clinic/components/VitalSignsForm";
import { SymptomsForm } from "@clinic/components/SymptomsForm";
import { DiagnosisForm } from "@clinic/components/DiagnosisForm";
import { PrescriptionForm } from "@clinic/components/PrescriptionForm";
import { ConsultationNotes } from "@clinic/components/ConsultationNotes";
import { PrescriptionPreview } from "@clinic/components/PrescriptionPreview";
import { useToast } from "@/components/ui/use-toast";

export default function OPDVisitPage() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [currentTab, setCurrentTab] = useState("vitals");
  const [showPreview, setShowPreview] = useState(false);

  const [consultationData, setConsultationData] = useState({
    vitals: {},
    symptoms: "",
    diagnosis: "",
    prescription: [],
    notes: ""
  });

  const patientInfo = {
    id: patientId,
    name: "Ahmed Ali",
    age: "32 years",
    gender: "Male",
    phone: "+92 300 1234567",
    lastVisit: "2024-01-15"
  };

  const handleSaveConsultation = () => {
    toast({
      title: "Consultation Saved",
      description: "Patient consultation has been saved successfully.",
    });
    navigate("/clinic/dashboard");
  };

  const handleGeneratePrescription = () => {
    setShowPreview(true);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => navigate("/clinic/dashboard")}
              className="p-2"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">OPD Consultation</h1>
              <p className="text-gray-600">Patient: {patientInfo.name} • Age: {patientInfo.age} • {patientInfo.gender}</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" onClick={handleGeneratePrescription}>
              <FileText className="h-4 w-4 mr-2" />
              Preview
            </Button>
            <Button onClick={handleSaveConsultation}>
              <Save className="h-4 w-4 mr-2" />
              Save Consultation
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Patient Info Card */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle>Patient Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm font-medium text-gray-600">Name</p>
                <p className="font-semibold">{patientInfo.name}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Age</p>
                <p>{patientInfo.age}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Gender</p>
                <p>{patientInfo.gender}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Phone</p>
                <p>{patientInfo.phone}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Last Visit</p>
                <p>{patientInfo.lastVisit}</p>
              </div>
            </CardContent>
          </Card>

          {/* Consultation Form */}
          <div className="lg:col-span-3">
            <Card>
              <CardContent className="p-6">
                <Tabs value={currentTab} onValueChange={setCurrentTab}>
                  <TabsList className="grid w-full grid-cols-5">
                    <TabsTrigger value="vitals">Vitals</TabsTrigger>
                    <TabsTrigger value="symptoms">Symptoms</TabsTrigger>
                    <TabsTrigger value="diagnosis">Diagnosis</TabsTrigger>
                    <TabsTrigger value="prescription">Prescription</TabsTrigger>
                    <TabsTrigger value="notes">Notes</TabsTrigger>
                  </TabsList>

                  <TabsContent value="vitals" className="space-y-4 mt-6">
                    <VitalSignsForm
                      data={consultationData.vitals}
                      onChange={(vitals) => setConsultationData(prev => ({ ...prev, vitals }))}
                    />
                  </TabsContent>

                  <TabsContent value="symptoms" className="space-y-4 mt-6">
                    <SymptomsForm
                      data={consultationData.symptoms}
                      onChange={(symptoms) => setConsultationData(prev => ({ ...prev, symptoms }))}
                    />
                  </TabsContent>

                  <TabsContent value="diagnosis" className="space-y-4 mt-6">
                    <DiagnosisForm
                      data={consultationData.diagnosis}
                      onChange={(diagnosis) => setConsultationData(prev => ({ ...prev, diagnosis }))}
                    />
                  </TabsContent>

                  <TabsContent value="prescription" className="space-y-4 mt-6">
                    <PrescriptionForm
                      data={consultationData.prescription}
                      onChange={(prescription) => setConsultationData(prev => ({ ...prev, prescription }))}
                    />
                  </TabsContent>

                  <TabsContent value="notes" className="space-y-4 mt-6">
                    <ConsultationNotes
                      data={consultationData.notes}
                      onChange={(notes) => setConsultationData(prev => ({ ...prev, notes }))}
                    />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Prescription Preview Modal */}
        {showPreview && (
          <PrescriptionPreview
            patientInfo={patientInfo}
            consultationData={consultationData}
            onClose={() => setShowPreview(false)}
          />
        )}
      </div>
    </DashboardLayout>
  );
}

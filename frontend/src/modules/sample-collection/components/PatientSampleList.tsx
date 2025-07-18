import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, User, TestTube, CheckCircle } from "lucide-react";
import { SampleCollectionForm } from "./SampleCollectionForm";
import { fetchPendingSamplePatients } from '@sample-collection/api/sampleCollectionApi';
import { calculateAge, cn } from "@/lib/utils";
import { useLabFormat } from "@/hooks/useLabFormat";



export function PatientSampleList() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [actionType, setActionType] = useState<"collect" | "collected">("collect");
  const { formatDate, formatTime, formatCurrency } = useLabFormat();



   useEffect(() => {
       async function loadPatients() {
         setLoading(true);
         try {
           const data = await fetchPendingSamplePatients();
           setPatients(data);
         } catch (error) {
           console.error('Failed to load patients:', error);
         } finally {
           setLoading(false);
         }
       }
       loadPatients();
     }, []);


  const filteredPatients = patients.filter(patient =>
    patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    patient.testOrdered.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCollectSample = (patient: any) => {
    setSelectedPatient(patient);
    setActionType("collect");
    setShowForm(true);
  };

  const handleCollectedSample = (patient: any) => {
    setSelectedPatient(patient);
    setActionType("collected");
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedPatient(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Pending</Badge>;
      case "collected":
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Collected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (showForm && selectedPatient) {
    return (
      <SampleCollectionForm
        patient={selectedPatient}
        actionType={actionType}
        onClose={handleCloseForm}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Search Patients
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by patient name, ID, or test..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Patients List */}
      <div className="grid gap-4">
        {filteredPatients.map((patient) => (
          <Card key={patient.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold text-lg">{patient.name}</h3>
                      <Badge variant="outline" className="font-mono">{patient.patientId}</Badge>
                      {getStatusBadge(patient.status)}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {calculateAge(patient.dateOfBirth)} • {patient?.gender ?patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : "-"} • {patient.contact}
                    </p>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="font-medium text-primary">{patient.testOrdered}</span>
                      <span className="text-muted-foreground">Ordered: {formatDate(patient.orderDate)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {patient.status === "pending" ? (
                    <>
                      <Button
                        onClick={() => handleCollectSample(patient)}
                        className="gap-2"
                      >
                        <TestTube className="h-4 w-4" />
                        Collect Sample
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => handleCollectedSample(patient)}
                        className="gap-2"
                      >
                        <CheckCircle className="h-4 w-4" />
                        Mark Collected
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      onClick={() => handleCollectedSample(patient)}
                      className="gap-2"
                    >
                      <CheckCircle className="h-4 w-4" />
                      View Collection
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredPatients.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">No patients found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search terms or check if there are any pending samples.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

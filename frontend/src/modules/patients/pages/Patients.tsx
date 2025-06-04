// 🌐 React + Hooks
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";

// 🔒 Auth
import { useAuth } from "@/contexts/AuthContext";

// 🍞 UI + Utils
import { format } from "date-fns";
import { calculateAge, cn } from "@/lib/utils";
import { useToast } from "@/components/ui/use-toast";

// 📦 API Client
import { apiClient } from "@/lib/api";

// 🧪 Lab/Test
import { useTestOptions } from "@/hooks/useTestOptions";
import { useLabFormat } from "@/hooks/useLabFormat";

// 🧍 Patients (modularized)
import { PatientCard } from "@patients/components/PatientCard";
import { PatientSearch } from "@patients/components/PatientSearch";
import { PatientEditDialog } from "@patients/components/PatientEditDialog";
import PatientRegistrationForm from "@patients/pages/PatientRegistrationForm";
import PatientTestSummary from "@patients/pages/PatientTestSummary";

// 🧾 Test Order
import { TestOrderForm } from "@labs/components/tests/TestOrderForm";

// 🧩 UI Kit (ShadCN or MUI)

  import { Button } from "@/components/ui/button";
  import{
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  }from "@/components/ui/card";
  import { Input } from "@/components/ui/input";
  import { Textarea } from "@/components/ui/textarea";
  import { Label } from "@/components/ui/label";
  import { Calendar } from "@/components/ui/calendar";
  import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  } from "@/components/ui/dialog";
  import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  }from "@/components/ui/form";
  import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  }from "@/components/ui/select";
  import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  } from "@/components/ui/tabs";
  import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  } from "@/components/ui/table";
  import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// 🧭 Icons
import {
  UserPlus,
  Filter,
  CalendarIcon,
  List,
  Grid,
  Plus,
  X,
  Pencil,
} from "lucide-react";

// 🌀 System
import LoadingScreen from "@/components/LoadingScreen";




// Define type above the component
type TestAssignment = {
  id: string;
  type: string;
  name: string;
  notes?: string;
};


// Define the form schema with validations
const formSchema = z.object({
  fullName: z.string().min(2, { message: "Name must be at least 2 characters" }),
  dateOfBirth: z.date({
    required_error: "Date of birth is required",
  }),
  gender: z.string({
    required_error: "Please select a gender",
  }),
  contactNumber: z.string().regex(/^\+?[0-9]{10,15}$/, {
    message: "Please enter a valid phone number",
  }),
  email: z.string().email({ message: "Invalid email address" }).optional().or(z.literal("")),
  address: z.string().optional(),
  referredBy: z.string().optional(),
});

type PatientFormValues = z.infer<typeof formSchema>;


export default function Patients() {
  const navigate = useNavigate();
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [patients, setPatients] = useState([]);
  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [registeredPatient, setRegisteredPatient] = useState<any | null>(null);
  const { formatDate } = useLabFormat();
  const { toast } = useToast();
  const { user, token } = useAuth();
  const labId = user?._id;
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);



  useEffect(() => {
    if (!labId) return;
    const fetchPatients = async () => {
       setLoadingPatients(true);
      try {
        const res = await apiClient.get(`/patients/by-lab/${labId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
             // console.log("🧪 Patients from API:", res.data); // ✅ Log it here

         const sortedPatients = res.data.sort((a, b) =>
              a.fullName.localeCompare(b.fullName)
            );


        setPatients(sortedPatients);
        setFilteredPatients(sortedPatients);
      } catch (err) {
       toast({ title: "Failed to load patients", variant: "destructive" });
           } finally {
             setLoadingPatients(false);
           }
    };
    fetchPatients();
  }, [labId]);

  const handleSearch = async (term: string) =>
  {
    if (!term) {

      // Return all patients in alphabetical order
          setFilteredPatients([...patients].sort((a, b) =>
            a.fullName.localeCompare(b.fullName, 'en', { sensitivity: 'base' })
          ));
          return;
    }

    const base = `apiClient/patients/search`;

    let url = "";
    if (/^\d{5}-\d{7}-\d$/.test(term)) {
      // CNIC format
      url = `${base}?cnic=${term}`;
    } else if (/^([A-Z]{2,4}-\d{3,5})$/i.test(term)) {
      // Patient ID like SL-1234
      url = `${base}?patientId=${term}`;
    } else if (/^03\d{9}$/.test(term)) {
      // Mobile number
      url = `${base}?contact=${term}`;
    } else {
      toast({
        title: "Invalid search",
        description: "Enter CNIC, Mobile, or Patient ID",
        variant: "destructive",
      });
      return;
    }

    try {
      const res = await apiClient.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Sort results alphabetically by name (case-insensitive)
        const sortedResults = (Array.isArray(res.data) ? res.data : [res.data])
        .sort((a, b) => a.fullName.localeCompare(b.fullName, 'en', { sensitivity: 'base' }));

        setFilteredPatients(sortedResults);
    } catch (error) {
      //console.error("❌ Search error", error);
      toast({
        title: "Not found",
        description: "No matching patient found",
        variant: "destructive",
      });
    }
  };
  const handleAddNewPatient = (searchTerm: string) => {
    setIsAddDialogOpen(true);
    setStep(1);

    setRegisteredPatient({
      fullName: '',
      contactNumber: searchTerm.match(/^03\d{9}$/) ? searchTerm : '',
      cnic: searchTerm.match(/^\d{5}-\d{7}-\d$/) ? searchTerm : '',
      patientId: '', // generated later
    });
  };

    if (loadingPatients) return <LoadingScreen/>;

  return (
   <>
    <div className="p-6 animate-fade-in">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-6">
        <h1 className="font-bold text-3xl">Patient Management</h1>

        {/* Patient Registration Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { setStep(1); setIsAddDialogOpen(true); }} className="text-sm sm:text-base px-3 sm:px-4 py-2">
              <Plus className="mr-2 h-4 w-4" />
              Add New Patient
            </Button>
          </DialogTrigger>
          <Dialog
            open={isAddDialogOpen}
            onOpenChange={(isOpen) => {
              setIsAddDialogOpen(isOpen);

              // 🧼 Reset states when dialog is closed
              if (!isOpen) {
                setStep(1);
                setRegisteredPatient(null);
              }
            }}
          >

           <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
             {step === 1 || !registeredPatient ? (
              <PatientRegistrationForm
                onSubmitSuccess={(patient) => {
                  setRegisteredPatient(patient);
                  // ✅ Add only if not already present
                    setPatients(prev => {
                            if (prev.some(p => p._id === patient._id)) return prev;
                            return [patient, ...prev];
                    });

                    setFilteredPatients(prev => {
                            if (prev.some(p => p._id === patient._id)) return prev;
                            return [patient, ...prev];
                    });
                  setStep(2);
                }}
                    defaultValues={registeredPatient || undefined}
              />
            ) : (
              <PatientTestSummary
                patient={registeredPatient}
                onBack={() => setStep(1)} // ✅ go back with existing data
                onSuccess={() => {
                    setStep(1); // Reset step
                    setIsAddDialogOpen(false); // ✅ THIS closes the dialog after invoice
                  }}
              />
            )}
          </DialogContent>
          </Dialog>
        </Dialog>
      </div>

      {/* Patients Tab View */}
      <Tabs defaultValue="view-patients" className="w-full">
        <TabsContent value="view-patients">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <div className="w-full sm:w-[300px]">
                    <PatientSearch
                      onSearch={handleSearch}
                      onSelectPatient={(patient) => {
                        setRegisteredPatient(patient);
                        setIsAddDialogOpen(true);
                        setStep(2);
                      }}
                      onAddNewPatient={(term) => {
                        setRegisteredPatient(null); // clear previous
                        setIsAddDialogOpen(true);
                        setStep(1); // go to registration step
                      }}
                    />


                  </div>
                {/*  <Button variant="outline" size="sm">
                    <Filter className="h-4 w-4 mr-2" />
                    Filter
                  </Button> */}

                </div>
                <div className="flex gap-2 mt-4 sm:mt-0">
                  <Button variant={viewMode === "card" ? "default" : "outline"} size="sm" onClick={() => setViewMode("card")}>
                    <Grid className="h-4 w-4" />
                  </Button>
                  <Button variant={viewMode === "table" ? "default" : "outline"} size="sm" onClick={() => setViewMode("table")}>
                    <List className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {viewMode === "card" ? (
                <div className="space-y-4">
                  {filteredPatients.length > 0 ? (
                    filteredPatients.map((patient) => (
                      <PatientCard key={patient._id}
                            patient={{
                                 id: patient.patientId,
                                 name: patient.fullName,
                                 gender: patient.gender,
                                 contact: patient.contactNumber,

                                 age: calculateAge(patient.dateOfBirth),
                                 registrationDate: new Date(patient.createdAt).toLocaleDateString(),
                            }}
                            onNewTest={(p) => {
                                setRegisteredPatient(patient);
                                setStep(2); // jump directly to test summary
                                setIsAddDialogOpen(true);
                            }}
                            onEdit={(p) => {
                               // console.log("🧪 Edit clicked, patient object:", patient);
                                setSelectedPatient(patient); // Use the original patient data from state
                                setIsEditDialogOpen(true);
                            }}
                      />
                    ))
                  ) : (
                    <p className="text-center py-8 text-muted-foreground">No patients found.</p>
                  )}
                </div>
              ) : (
                <div className="rounded-md border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Patient ID</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Age</TableHead>
                        <TableHead>Gender</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Registration Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPatients.length > 0 ? (
                        filteredPatients.map((patient) => (
                          <TableRow key={patient._id}>
                            <TableCell>{patient.patientId}</TableCell>
                            <TableCell>{patient.fullName}</TableCell>
                       {/*  <TableCell>{new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()}year</TableCell> */}
                            <TableCell>{calculateAge(patient.dateOfBirth)}</TableCell>
                            <TableCell>{patient?.gender? patient.gender.charAt(0).toUpperCase()+patient.gender.slice(1): "-"}</TableCell>
                            <TableCell>{patient.contactNumber}</TableCell>
                            <TableCell>{formatDate(patient.createdAt)}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button size="sm" variant="outline" onClick={() => navigate(`/patients/${patient.patientId}`)}>View</Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setRegisteredPatient(patient);
                                    setStep(2);
                                    setIsAddDialogOpen(true);
                                  }}
                                >
                                  New Test
                                </Button>
                              <Button
                                 variant="outline"
                                 size="sm"
                                 onClick={() => {
                                 console.log("🧪 Edit clicked, patient object:", patient);
                                     setSelectedPatient(patient);
                                     setIsEditDialogOpen(true);
                                   }}
                              >
                              <Pencil className="h-4 w-4 mr-1" />
                             </Button>
                            </div>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                            No patients found.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>

    <PatientEditDialog
            open={isEditDialogOpen}
            onClose={() => setIsEditDialogOpen(false)}
            patient={selectedPatient}
              // Fix the onSave handler:
              onSave={(updated) => {
                setPatients(prev => prev.map(p => p._id === updated._id ? updated : p));
                setFilteredPatients(prev => prev.map(p => p._id === updated._id ? updated : p));
                setIsEditDialogOpen(false);
              }}
          />
  </>
  );
}

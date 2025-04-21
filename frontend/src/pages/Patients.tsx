import { useTestOptions } from "@/hooks/useTestOptions";
import { useState, useEffect  } from "react";
import PatientRegistrationForm from "./PatientRegistrationForm"; // hypothetical file split
import PatientTestSummary from "./PatientTestSummary"; // step 2 UI form component
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PatientSearch } from "@/components/patients/PatientSearch";
import { UserPlus, Filter, CalendarIcon, List, Grid, Plus, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PatientCard } from "@/components/patients/PatientCard";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { format } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import axios from "axios";


import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/use-toast";
import { TestOrderForm } from "@/components/tests/TestOrderForm";
import { API_BASE_URL } from "@/lib/constants"; // or wherever you store it
import { useAuth } from "@/contexts/AuthContext"; // if you have a user context

// Mock data for demonstration
const mockPatients = [
  {
    id: "PAT-12345",
    name: "John Doe",
    age: 35,
    gender: "Male",
    contact: "+1 (555) 123-4567",
    email: "john.doe@example.com",
    address: "123 Main St, Anytown, USA",
    registrationDate: "2025-01-15",
    recentTests: [
      {
        id: "TEST-001",
        name: "Blood Glucose",
        date: "2025-04-10",
        status: "completed" as const,
      },
      {
        id: "TEST-002",
        name: "Lipid Profile",
        date: "2025-04-02",
        status: "completed" as const,
      },
    ],
  },
  {
    id: "PAT-12346",
    name: "Jane Smith",
    age: 42,
    gender: "Female",
    contact: "+1 (555) 987-6543",
    email: "jane.smith@example.com",
    address: "456 Oak Ave, Somewhere, USA",
    registrationDate: "2025-02-20",
    recentTests: [
      {
        id: "TEST-003",
        name: "COVID-19 PCR",
        date: "2025-04-12",
        status: "pending" as const,
      },
    ],
  },
  {
    id: "PAT-12347",
    name: "Robert Johnson",
    age: 58,
    gender: "Male",
    contact: "+1 (555) 456-7890",
    email: "robert.johnson@example.com",
    address: "789 Pine St, Nowhere, USA",
    registrationDate: "2025-03-05",
    recentTests: [],
  },
  {
    id: "PAT-12348",
    name: "Maria Garcia",
    age: 29,
    gender: "Female",
    contact: "+1 (555) 234-5678",
    email: "maria.garcia@example.com",
    address: "101 Maple Dr, Elsewhere, USA",
    registrationDate: "2025-03-10",
    recentTests: [
      {
        id: "TEST-004",
        name: "Complete Blood Count",
        date: "2025-04-05",
        status: "completed" as const,
      },
    ],
  },
];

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

  const { toast } = useToast();
  const { user, token } = useAuth();
  const labId = user?._id;

  useEffect(() => {
    if (!labId) return;
    const fetchPatients = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/patients/by-lab/${labId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
              console.log("🧪 Patients from API:", res.data); // ✅ Log it here

         const sortedPatients = res.data.sort((a, b) =>
              a.fullName.localeCompare(b.fullName)
            );


        setPatients(sortedPatients);
        setFilteredPatients(sortedPatients);
      } catch (err) {
        console.error("Failed to fetch patients", err);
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

    const base = `${API_BASE_URL}/patients/search`;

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
      const res = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Sort results alphabetically by name (case-insensitive)
        const sortedResults = (Array.isArray(res.data) ? res.data : [res.data])
        .sort((a, b) => a.fullName.localeCompare(b.fullName, 'en', { sensitivity: 'base' }));

        setFilteredPatients(sortedResults);
    } catch (error) {
      console.error("❌ Search error", error);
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



  return (
    <div className="p-6 animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-bold text-3xl">Patient Management</h1>

        {/* Patient Registration Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { setStep(1); setIsAddDialogOpen(true); }}>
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
                                  age: new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear(),
                                 registrationDate: new Date(patient.createdAt).toLocaleDateString(),
                            }}
                            onNewTest={(p) => {
                                setRegisteredPatient(patient);
                                setStep(2); // jump directly to test summary
                                setIsAddDialogOpen(true);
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
                            <TableCell>{new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()}</TableCell>
                            <TableCell>{patient.gender}</TableCell>
                            <TableCell>{patient.contactNumber}</TableCell>
                            <TableCell>{new Date(patient.createdAt).toLocaleDateString()}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button size="sm" variant="outline" onClick={() => navigate(`/patients/profile/${patient._id}`)}>View</Button>
                                <Button size="sm" variant="outline" onClick={() => onNewTest?.(patient)}>New Test</Button>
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
  );
}

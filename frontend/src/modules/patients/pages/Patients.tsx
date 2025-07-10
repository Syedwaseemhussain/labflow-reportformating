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
  Search,
  Pencil,
  Loader2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

// 🌀 System
import LoadingScreen from "@/components/LoadingScreen";
import { IfHasPermission } from "@/components/secure/IfHasPermission";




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


// ... (existing imports remain the same)

export default function Patients() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [showInvoice, setShowInvoice] = useState(false);
  const [generatedInvoice, setGeneratedInvoice] = useState(null);
  const [registeredPatient, setRegisteredPatient] = useState<any | null>(null);
  const { formatDate } = useLabFormat();
  const { toast } = useToast();
  const { user, token } = useAuth();
  const labId = user?._id;
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);

  // Search state management
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchActive, setIsSearchActive] = useState(false);
  useEffect(() => {
    if (!labId) return;
    const fetchPatients = async () => {
      setLoadingPatients(true);
      try {
        const res = await apiClient.get(`/patients/by-lab/${labId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const sortedPatients = res.data.sort((a, b) =>
          a.fullName.localeCompare(b.fullName)
        );
        setPatients(sortedPatients);
      } catch (err) {
        toast({ title: "Failed to load patients", variant: "destructive" });
      } finally {
        setLoadingPatients(false);
      }
    };
    fetchPatients();
  }, [labId, token, toast]);

  // Fixed search handler - frontend filtering
  const handleSearch = (term: string) => {
    setSearchTerm(term);
    setIsSearchActive(!!term.trim());

    if (!term.trim()) {
      setSearchResults([]);
      return;
    }

    const lowerTerm = term.toLowerCase();

    // Filter patients based on search term
    const results = patients.filter(patient => {
      return (
        patient.fullName?.toLowerCase().includes(lowerTerm) ||
        patient.patientId?.toLowerCase().includes(lowerTerm) ||
        patient.contactNumber?.toLowerCase().includes(lowerTerm) ||
        (patient.cnic && patient.cnic.toLowerCase().includes(lowerTerm)) ||
        (patient.email && patient.email.toLowerCase().includes(lowerTerm))
      );
    });

    setSearchResults(results);
  };

  const handleAddNewPatient = () => {
    setIsAddDialogOpen(true);
    setStep(1);
    setRegisteredPatient({
      fullName: '',
      contactNumber: '',
      cnic: '',
      patientId: '',
    });
  };

  const displayPatients = isSearchActive ? searchResults : patients;

  if (loadingPatients) return <LoadingScreen/>;

  return (
    <>
      <div className="p-6 animate-fade-in">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-6">
        <div className=" mb-6">
          <h1 className="font-bold text-3xl">Patient Management</h1>

          <div className="flex items-center gap-2 mt-1">
          <span className="text-sm font-medium text-muted-foreground ">Total Patients</span>
            <Badge variant="outline" className="bg-primary/10 text-primary px-3 py-1 text-sm">
              {patients.length}
            </Badge>
          </div>
        </div>

          {/* Patient Registration Dialog */}
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <IfHasPermission permission="add_patient">
                <Button onClick={handleAddNewPatient} className="text-sm sm:text-base px-3 sm:px-4 py-2">
                  <Plus className="mr-2 h-4 w-4" />
                  Add New Patient
                </Button>
              </IfHasPermission>

            </DialogTrigger>
            <Dialog
              open={isAddDialogOpen}
              onOpenChange={(isOpen) => {
                setIsAddDialogOpen(isOpen);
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
                      setPatients(prev => {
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
                    onBack={() => setStep(1)}
                    onSuccess={() => {
                      setIsAddDialogOpen(false);
                      setGeneratedInvoice(null);
                    }}
                 // this to open invoice dialog from summary
                    onRegisterInvoice={() => setShowInvoice(true)}
                    showInvoice={showInvoice}
                    setShowInvoice={setShowInvoice}
                    generatedInvoice={generatedInvoice}
                    setGeneratedInvoice={setGeneratedInvoice}
                    setIsAddDialogOpen={setIsAddDialogOpen}
                    setStep={setStep}
                    setRegisteredPatient={setRegisteredPatient}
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
                    {/* Search Input */}
                    <div className="w-full sm:w-[300px] relative">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search patients by name, ID, or contact..."
                          className="pl-9 text-xs sm:text-sm w-full"
                          value={searchTerm}
                          onChange={(e) => handleSearch(e.target.value)}
                        />
                      </div>
                    </div>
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
                    {displayPatients.length > 0 ? (
                      displayPatients.map((patient) => (
                        <PatientCard
                          key={patient._id}
                          patient={{
                            id: patient.patientId,
                            name: patient.fullName,
                            gender: patient.gender,
                            contact: patient.contactNumber,
                            age: calculateAge(patient.dateOfBirth),
                            registrationDate: new Date(patient.createdAt).toLocaleDateString(),
                          }}
                          onNewTest={() => {
                            setRegisteredPatient(patient);
                            setStep(2);
                            setIsAddDialogOpen(true);
                          }}
                          onEdit={() => {
                            setSelectedPatient(patient);
                            setIsEditDialogOpen(true);
                          }}
                        />
                      ))
                    ) : (
                      <p className="text-center py-8 text-muted-foreground">
                        {isSearchActive
                          ? "No patients match your search"
                          : "No patients found. Add your first patient!"}
                      </p>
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
                        {displayPatients.length > 0 ? (
                          displayPatients.map((patient) => (
                            <TableRow key={patient._id}>
                              <TableCell>{patient.patientId}</TableCell>
                              <TableCell>{patient.fullName}</TableCell>
                              <TableCell>{calculateAge(patient.dateOfBirth)}</TableCell>
                              <TableCell>{patient?.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : "-"}</TableCell>
                              <TableCell>{patient.contactNumber}</TableCell>
                              <TableCell>{formatDate(patient.createdAt)}</TableCell>
                              <TableCell>
                                <div className="flex gap-2">

                                  <IfHasPermission permission="profile_patient">
                                    <Button size="sm" variant="outline" onClick={() => navigate(`/patients/${patient.patientId}`)}>
                                      View
                                    </Button>
                                  </IfHasPermission>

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
                                  <IfHasPermission permission="edit_patient">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setSelectedPatient(patient);
                                        setIsEditDialogOpen(true);
                                      }}
                                    >
                                      <Pencil className="h-4 w-4 mr-1" />
                                    </Button>
                                  </IfHasPermission>

                                </div>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">
                              {isSearchActive
                                ? "No patients match your search"
                                : "No patients found. Add your first patient!"}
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
        onSave={(updated) => {
          setPatients(prev => prev.map(p => p._id === updated._id ? updated : p));
          setIsEditDialogOpen(false);
        }}
      />
    </>
  );
}

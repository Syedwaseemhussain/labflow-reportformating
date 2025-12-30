// 🌐 React + Hooks
import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

// 🔒 Auth
import { useAuth } from "@/contexts/AuthContext";

// 🍞 UI + Utils
import { calculateAge } from "@/lib/utils";
import { useToast } from "@/components/ui/use-toast";

// 📦 API Client
import { apiClient } from "@/lib/api";

// 🧪 Lab/Test
import { useLabFormat } from "@/hooks/useLabFormat";

// 🧍 Patients (modularized)
import { PatientCard } from "@patients/components/PatientCard";
import { PatientEditDialog } from "@patients/components/PatientEditDialog";
import PatientRegistrationForm from "@patients/pages/PatientRegistrationForm";
import PatientTestSummary from "@patients/pages/PatientTestSummary";
import PatientAndTestDialog from "../components/PatientAndTestDialog";

// 🧩 UI Kit (ShadCN)
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

// 🧭 Icons
import { Plus, Grid, List, Search, Pencil, Loader2, PlusCircle, Settings } from "lucide-react";

// 🌀 System
import LoadingScreen from "@/components/LoadingScreen";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import Pagination from "@/components/Pagination";

import DailyTests from "../components/DailyTests";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// ---------- Utilities ----------
function normalizeDob(dob: any): Date | undefined {
  if (!dob) return undefined;
  if (typeof dob === "string") {
    const dt = new Date(dob);
    return isNaN(dt.getTime()) ? undefined : dt;
  }
  if (dob && typeof dob === "object" && "$date" in dob) {
    const dt = new Date(dob.$date);
    return isNaN(dt.getTime()) ? undefined : dt;
  }
  return undefined;
}

function computeAgeForList(dobLike?: any, birthYear?: number): string {
  const dob = normalizeDob(dobLike);
  if (dob) return calculateAge(dob);
  if (typeof birthYear === "number" && birthYear > 0) {
    const yrs = new Date().getFullYear() - birthYear;
    return `${yrs} ${yrs === 1 ? "year" : "years"}`;
  }
  return "N/A";
}

// ---------- Component ----------
export default function Patients() {
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const { formatDate } = useLabFormat();
  const { toast } = useToast();
  const labId = user?._id;

  // Data + UI state
  const [patients, setPatients] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(25);
  const [total, setTotal] = useState(0);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [hasFetchedOnce, setHasFetchedOnce] = useState(false);

  // const [viewMode, setViewMode] = useState<"card" | "table">("card");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [showInvoice, setShowInvoice] = useState(false);
  const [generatedInvoice, setGeneratedInvoice] = useState<any | null>(null);
  const [registeredPatient, setRegisteredPatient] = useState<any | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const [isQuickTestDialogOpen, setIsQuickTestDialogOpen] = useState(false);

  // Search (debounced)
  const [rawSearch, setRawSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Sorting (alphabetical default by fullName)
  const [sortBy, setSortBy] = useState<"fullName" | "patientId" | "contactNumber" | "gender" | "createdAt">(() => {
    if (!labId) return "fullName";
    const saved = localStorage.getItem(`lab_${labId}_defaultSortBy`);
    return (saved as typeof sortBy) || "fullName";
  });

  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(() => {
    if (!labId) return "asc";
    const saved = localStorage.getItem(`lab_${labId}_defaultSortOrder`);
    return (saved as "asc" | "desc") || "asc";
  });

  const [showSortSettings, setShowSortSettings] = useState(false);


  const [activeView, setActiveView] = useState<'patients' | 'dailyTests'>('patients');
  const [dailyTests, setDailyTests] = useState<any[]>([]);


  //Patient View
  // ✅ Initialize from localStorage (default = "card")
  const [viewMode, setViewMode] = useState<"card" | "table">(() => {
    return (localStorage.getItem("patientsViewMode") as "card" | "table") || "card";
  });

  // ✅ Whenever user changes mode, persist to localStorage
  useEffect(() => {
    localStorage.setItem("patientsViewMode", viewMode);
  }, [viewMode]);

  //  Persist changes when sorting updates
  useEffect(() => {
    if (labId) {
      localStorage.setItem(`lab_${labId}_defaultSortBy`, sortBy);
      localStorage.setItem(`lab_${labId}_defaultSortOrder`, sortOrder);
    }
  }, [sortBy, sortOrder, labId]);




  // Debounce search typing
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(rawSearch), 400);
    return () => clearTimeout(t);
  }, [rawSearch]);

  // Fetch patients
  const fetchPatients = useCallback(async () => {
    if (!labId) return;
    setLoadingPatients(true);
    try {
      const res = await apiClient.get(`/patients/by-lab/${labId}`, {
        params: {
          page,
          pageSize,
          search: debouncedSearch.trim(),
          sort: sortBy,
          order: sortOrder,
        },
        headers: { Authorization: `Bearer ${token}` },
      });

      // Expecting: { data, total, page, pageSize, totalPages }
      const { data, total: totalCount, page: currentPage } = res.data || {};
      setPatients(data || []);
      setTotal(totalCount || 0);
      setPage(currentPage || page);
      setHasFetchedOnce(true);
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to load patients", variant: "destructive" });
    } finally {
      setLoadingPatients(false);
    }
  }, [labId, token, toast, page, pageSize, debouncedSearch, sortBy, sortOrder]);

  // Initial + reactive fetch
  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  // Handlers
  const pageCount = Math.max(1, Math.ceil((total || 0) / pageSize));

  const handlePageChange = (newPage: number) => {
    setPage(newPage); // fetch runs via effect
  };

  const handleHeaderSort = (column: typeof sortBy) => {
    setSortBy(column);
    setSortOrder((prev) => (column === sortBy ? (prev === "asc" ? "desc" : "asc") : "asc"));
    setPage(1);
  };

  const handleAddNewPatient = () => {
    setIsAddDialogOpen(true);
    setStep(1);
    setRegisteredPatient({
      fullName: "",
      contactNumber: "",
      cnic: "",
      patientId: "",
    });
  };

  // First-load blocking loader only
  if (loadingPatients && !hasFetchedOnce) return <LoadingScreen />;

  return (
    <>
      <div className="p-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-2 mb-6">
          <div className="mb-6">
            <h1 className="font-bold text-3xl">Patient Management</h1>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-medium text-muted-foreground">Total Patients</span>
              <Badge variant="outline" className="bg-primary/10 text-primary px-3 py-1 text-sm">
                {total}
              </Badge>
            </div>
          </div>
          <div className="flex gap-2 items-center">
            {/* "Quick Test" Button - REPLACE THIS SECTION */}
            <IfHasPermission permission="add_patient">
              <Button
                onClick={() => setIsQuickTestDialogOpen(true)}
                className="text-sm sm:text-base px-3 sm:px-4 py-2"
              >
                <PlusCircle />
                Quick Test Order
              </Button>
            </IfHasPermission>


            {/* New Patient */}
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <IfHasPermission permission="add_patient">
                  <Button onClick={handleAddNewPatient} className="text-sm sm:text-base px-3 sm:px-4 py-2">
                    <Plus />
                    Add New Patient
                  </Button>
                </IfHasPermission>
              </DialogTrigger>
              <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
                {step === 1 || !registeredPatient ? (
                  <PatientRegistrationForm
                    onSubmitSuccess={(patient) => {
                      setRegisteredPatient(patient);
                      setPatients((prev) => {
                        if (prev.some((p) => p._id === patient._id)) return prev;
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
          </div>
        </div>

        {/* Search + View toggle */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4">
          <div className="w-full sm:w-[300px] relative flex items-center">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search patients by name, ID, or contact..."
              className="pl-9 text-xs sm:text-sm w-full"
              value={rawSearch}
              onChange={(e) => {
                setRawSearch(e.target.value);
                setPage(1);
              }}
            />
            {loadingPatients && hasFetchedOnce && (
              <Loader2 className="ml-2 h-4 w-4 animate-spin text-muted-foreground" />
            )}
          </div>
          <div className="flex flex-col gap-2">

            {/* Top Row: Patients / Daily Tests Buttons */}
            <div className="flex flex-wrap gap-2">
              <Button
                variant={activeView === "patients" ? "default" : "outline"}
                onClick={() => setActiveView("patients")}
              >
                Patients
              </Button>

              <Button
                variant={activeView === "dailyTests" ? "default" : "outline"}
                onClick={() => setActiveView("dailyTests")}
              >
                📅 Daily Tests
              </Button>
            </div>



            {/* Second Row: Grid/List Toggle (only in Patients view) */}
            {activeView === "patients" && (
              <div className="flex gap-2 justify-start sm:justify-end">


                <Button
                  variant={viewMode === "card" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("card")}
                  title="Card View"
                >
                  <Grid className="h-4 w-4" />
                </Button>

                <Button
                  variant={viewMode === "table" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setViewMode("table")}
                  title="Table View"
                >
                  <List className="h-4 w-4" />
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSortSettings(true)}
                  title="Configure default sorting"
                >
                  <Settings className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

        </div>

        {/* Body */}
        {activeView === 'patients' ? (
          <Tabs defaultValue="view-patients" className="w-full">
            <TabsContent value="view-patients">
              <Card>
                <CardHeader />
                <CardContent>
                  {viewMode === "card" ? (
                    <div className="space-y-4">
                      {patients.length > 0 ? (
                        patients.map((patient) => (
                          <PatientCard
                            key={patient._id}
                            patient={{
                              id: patient.patientId,
                              name: patient.fullName,
                              gender: patient.gender,
                              contact: patient.contactNumber,
                              age: computeAgeForList(patient.dateOfBirth, patient.birthYear),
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
                        <p className="text-center py-8 text-muted-foreground">No patients found.</p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-md border overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead
                              role="button"
                              onClick={() => handleHeaderSort("patientId")}
                              className="cursor-pointer select-none"
                              aria-sort={sortBy === "patientId" ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}
                            >
                              Patient ID {sortBy === "patientId" && (sortOrder === "asc" ? "▲" : "▼")}
                            </TableHead>

                            <TableHead
                              role="button"
                              onClick={() => handleHeaderSort("fullName")}
                              className="cursor-pointer select-none"
                              aria-sort={sortBy === "fullName" ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}
                            >
                              Name {sortBy === "fullName" && (sortOrder === "asc" ? "▲" : "▼")}
                            </TableHead>

                            <TableHead>Age</TableHead>

                            <TableHead
                              role="button"
                              onClick={() => handleHeaderSort("gender")}
                              className="cursor-pointer select-none"
                              aria-sort={sortBy === "gender" ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}
                            >
                              Gender {sortBy === "gender" && (sortOrder === "asc" ? "▲" : "▼")}
                            </TableHead>

                            <TableHead
                              role="button"
                              onClick={() => handleHeaderSort("contactNumber")}
                              className="cursor-pointer select-none"
                              aria-sort={sortBy === "contactNumber" ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}
                            >
                              Contact {sortBy === "contactNumber" && (sortOrder === "asc" ? "▲" : "▼")}
                            </TableHead>

                            <TableHead
                              role="button"
                              onClick={() => handleHeaderSort("createdAt")}
                              className="cursor-pointer select-none"
                              aria-sort={sortBy === "createdAt" ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}
                            >
                              Registration Date {sortBy === "createdAt" && (sortOrder === "asc" ? "▲" : "▼")}
                            </TableHead>

                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>

                        <TableBody>
                          {patients.length > 0 ? (
                            patients.map((patient) => (
                              <TableRow key={patient._id}>
                                <TableCell>{patient.patientId}</TableCell>
                                <TableCell>{patient.fullName}</TableCell>
                                <TableCell>{computeAgeForList(patient.dateOfBirth, patient.birthYear)}</TableCell>
                                <TableCell>
                                  {patient?.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : "-"}
                                </TableCell>
                                <TableCell>{patient.contactNumber}</TableCell>
                                <TableCell>{formatDate(patient.createdAt)}</TableCell>
                                <TableCell>
                                  <div className="flex gap-2">
                                    <IfHasPermission permission="profile_patient">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => navigate(`/patients/${patient.patientId}`)}
                                      >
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
        ) : (
          // 👇 new component
          <DailyTests
            data={dailyTests}
          // onViewReport={(id) => handleViewReport(id)}
          // onCancel={(id) => handleCancelTest(id)}
          />

        )}

        {/* Footer: Pagination + range hint */}
        {activeView === "patients" && (
          <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-sm text-muted-foreground">
              Showing <span className="font-medium">{total ? (page - 1) * pageSize + 1 : 0}</span>–
              <span className="font-medium">{Math.min(page * pageSize, total)}</span> of{" "}
              <span className="font-medium">{total}</span>
            </div>

            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={(newPage) => setPage(newPage)}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setPage(1);
              }}
            />

          </div>
        )}

      </div>
      <PatientAndTestDialog
        open={isQuickTestDialogOpen}
        setOpen={setIsQuickTestDialogOpen}
        onSuccess={(data) => {
          //console.log('Quick test successful:', data);
          //setIsQuickTestDialogOpen(false);

          // Agar new patient create hua hai toh list update karo
          if (data?.patient) {
            setPatients((prev) => {
              if (prev.some((p) => p._id === data.patient._id)) return prev;
              return [data.patient, ...prev];
            });
          }

          // Success toast show karo
          toast({
            title: "✅ Quick Test Completed!",
            description: `Patient registered and tests assigned successfully`,
          });
        }}
      />
      {/* Edit Dialog */}
      <PatientEditDialog
        open={isEditDialogOpen}
        onClose={() => setIsEditDialogOpen(false)}
        patient={selectedPatient}
        onSave={(updated) => {
          setPatients((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
          setIsEditDialogOpen(false);
        }}
      />

      <Dialog open={showSortSettings} onOpenChange={setShowSortSettings}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Default Sorting Preferences</DialogTitle>
            <DialogDescription>
              Set how patients should be sorted by default for this lab
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Sort By</label>
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fullName">📝 Alphabetical (Name)</SelectItem>
                  <SelectItem value="patientId">🔢 Numerical (Patient ID)</SelectItem>
                  <SelectItem value="createdAt">📅 Registration Date</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Order</label>
              <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as "asc" | "desc")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="asc">↑ Ascending</SelectItem>
                  <SelectItem value="desc">↓ Descending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button onClick={() => setShowSortSettings(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

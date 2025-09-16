// PatientTestSummary.tsx
import React, { useMemo, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label"; // ✅ Yeh line add karni hai
import { useTestOptions } from "@labs/hooks/useTestOptions";
import InvoiceDialog from "@finances/components/InvoiceDialog";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { calculateAge } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, X, Search } from "lucide-react";
import { usePaymentMethods } from "@finances/hooks/usePaymentMethods";
import { useBankCards } from "@finances/hooks/useBankCards";
import { useDoctorReferrals } from "@doctor-referrals/hooks/useDoctorReferrals";
import { useLabFormat } from "@/hooks/useLabFormat";
import { useInvoiceGeneration } from "@patients/hooks/useInvoiceGeneration";
import BillingPaymentSection from "@patients/components/BillingPaymentSection";

// --- Age helpers ---
function normalizeDob(dob: any): Date | undefined {
  if (!dob) return undefined;
  if (typeof dob === "string") return new Date(dob);
  if (dob && typeof dob === "object" && "$date" in dob) return new Date(dob.$date);
  return undefined;
}

function computeAgeLabel(dobLike?: any, birthYear?: number): string {
  const dob = normalizeDob(dobLike);
  if (dob) return calculateAge(dob);
  if (typeof birthYear === "number" && birthYear > 0) {
    const years = new Date().getFullYear() - birthYear;
    return `${years} ${years === 1 ? "year" : "years"}`;
  }
  return "N/A";
}

interface PatientTestSummaryProps {
  patient: any;
  onSuccess?: () => void;
  generatedInvoice: any;
  setGeneratedInvoice: (invoice: any) => void;
  showInvoice: boolean;
  setShowInvoice: (show: boolean) => void;
  setStep: (step: number) => void;
  setRegisteredPatient: (patient: any) => void;
  setIsAddDialogOpen: (isOpen: boolean) => void;
}

const PatientTestSummary: React.FC<PatientTestSummaryProps> = ({
  patient, onSuccess, generatedInvoice,
  setGeneratedInvoice, showInvoice, setShowInvoice,
  setStep, setRegisteredPatient, setIsAddDialogOpen,
}) => {
  const { toast } = useToast();
  const { testTypes, testNames } = useTestOptions();
  const { cards } = useBankCards();

  // Invoice generation hook
  const { generateInvoice, isGenerating, setGeneratedInvoice: setHookGeneratedInvoice } =
    useInvoiceGeneration({
      onSuccess: (invoice) => {
        setGeneratedInvoice(invoice);
        setShowInvoice(true);
      }
    });

  const [selectedTests, setSelectedTests] = useState<any[]>([
    { type: "", category: "", name: "", price: 0, timeRequired: "", _id: "" },
  ]);
  const [discount, setDiscount] = useState(0);
  const { methods, fetchMethods } = usePaymentMethods();
  const [paymentMethod, setPaymentMethod] = useState("");
  const [bankName, setBankName] = useState("");
  const [status, setStatus] = useState("");
  const [paidAmount, setPaidAmount] = useState(0);
  const { referrals: doctors } = useDoctorReferrals();
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | undefined>();
  const [isPaymentMethodDialogOpen, setIsPaymentMethodDialogOpen] = useState(false);
  const [searchDoctor, setSearchDoctor] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [duplicateTestError, setDuplicateTestError] = useState("");
  const [testSearchQuery, setTestSearchQuery] = useState("");
  const [filteredTests, setFilteredTests] = useState<any[]>([]);
  const [showPaymentMethod, setShowPaymentMethod] = useState(false);

  // Calculate amounts
  const subtotal = useMemo(() => selectedTests.reduce((sum, t) => sum + (t.price || 0), 0), [selectedTests]);
  const discountAmount = useMemo(() => subtotal * (discount / 100), [subtotal, discount]);
  const totalAmount = useMemo(() => subtotal - discountAmount, [subtotal, discountAmount]);

  // Auto-set paid amount based on status
  useEffect(() => {
    if (status === "Paid") {
      setPaidAmount(totalAmount);
    } else if (status === "Unpaid") {
      setPaidAmount(0);
    }
  }, [status, totalAmount]);

  // Create test list for search
  useEffect(() => {
    const allTests: any[] = [];
    testTypes.forEach(type => {
      (testNames[type] || []).forEach((test: any) => {
        allTests.push({ ...test, type, displayName: `${test.testName} (${type})` });
      });
    });
    setFilteredTests(allTests);
  }, [testTypes, testNames]);

  // Sync invoice state
  useEffect(() => {
    if (generatedInvoice) setHookGeneratedInvoice(generatedInvoice);
  }, [generatedInvoice, setHookGeneratedInvoice]);

  // Filter tests based on search query
  const filteredTestOptions = useMemo(() => {
    if (!testSearchQuery) return filteredTests;
    const query = testSearchQuery.toLowerCase();
    return filteredTests.filter(test =>
      test.displayName.toLowerCase().includes(query) ||
      test.testName.toLowerCase().includes(query) ||
      test.type.toLowerCase().includes(query)
    );
  }, [testSearchQuery, filteredTests]);

  const filteredDoctors = useMemo(() =>
    doctors.filter(doctor => doctor.doctorName.toLowerCase().includes(searchDoctor.toLowerCase())),
    [doctors, searchDoctor]
  );

  const handleTestChange = (index: number, field: string, value: string) => {
    const updated = [...selectedTests];

    if (field === "test") {
      const selectedTest = filteredTestOptions.find(t => t._id === value);
      if (selectedTest) {
        // Check for duplicate
        const isDuplicate = updated.some((t, i) => i !== index && t._id === selectedTest._id);
        if (isDuplicate) {
          setDuplicateTestError("Cannot add the same test multiple times");
          return;
        }

        updated[index] = {
          ...updated[index],
          type: selectedTest.type,
          name: selectedTest.testName,
          price: selectedTest.price || 0,
          timeRequired: selectedTest.timeRequired || "N/A",
          _id: selectedTest._id,
        };
        setDuplicateTestError("");
      }
    }
    setSelectedTests(updated);
  };

  const handleAddTest = () => {
    setSelectedTests([...selectedTests, { type: "", category: "", name: "", price: 0, timeRequired: "", _id: "" }]);
    setDuplicateTestError("");
    setTestSearchQuery("");
  };

  const handleRemoveTest = (index: number) => {
    const updated = [...selectedTests];
    updated.splice(index, 1);
    setSelectedTests(updated);
    setDuplicateTestError("");
  };

  const handleRegisterInvoice = async () => {
    if (!patient?._id) {
      toast({ title: "Patient Required", variant: "destructive" });
      return;
    }

    try {
      await generateInvoice(
        patient._id,
        selectedTests.filter(t => t._id),
        discount,
        status,
        paymentMethod,
        bankName,
        paidAmount,
        totalAmount,
        selectedDoctorId,
        searchDoctor
      );
    } catch (error) {
      console.error("Invoice registration failed:", error);
    }
  };

  const handleFullClose = () => {
    setShowInvoice(false);
    setStep(1);
    setRegisteredPatient(null);
    setIsAddDialogOpen(false);
    onSuccess?.();
  };

  const normalizedPatient = {
    fullName: patient?.fullName || patient?.name || "N/A",
    contactNumber: patient?.contactNumber || patient?.contact || "N/A",
    gender: patient?.gender || "N/A",
    patientId: patient?.patientId || "N/A",
    dateOfBirth: patient?.dateOfBirth || null,
    _id: patient?._id || null,
    age: computeAgeLabel(patient?.dateOfBirth, patient?.birthYear),
  };

  return (
    <div className="space-y-6 px-4 sm:px-6 md:px-8 py-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Patient Test Summary</h2>
      </div>

      <Card className="p-4">
        <CardHeader><CardTitle>Patient Details</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
            <p><strong>Patient ID:</strong> {normalizedPatient.patientId}</p>
            <p><strong>Name:</strong> {normalizedPatient.fullName}</p>
            <p><strong>Age:</strong> {normalizedPatient.age}</p>
            <p><strong>Gender:</strong> {normalizedPatient.gender.charAt(0).toUpperCase() + normalizedPatient.gender.slice(1)}</p>
            <p><strong>Contact:</strong> {normalizedPatient.contactNumber}</p>
          </div>
        </CardContent>

        <CardHeader><CardTitle>Assign Tests</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {selectedTests.map((test, index) => (
            <div key={index} className="grid grid-cols-1 gap-4 border p-3 rounded-md">
              <div className="flex flex-wrap items-end gap-2">
                <div className="flex-1">
                  <Label>Test</Label> {/* ✅ Ab yeh kaam karega */}
                  <Select value={test._id} onValueChange={(val) => handleTestChange(index, "test", val)}>
                    <SelectTrigger><SelectValue placeholder="Select Test" /></SelectTrigger>
                    <SelectContent className="max-h-60 overflow-y-auto">
                      <div className="px-3 py-2 border-b">
                        <div className="relative">
                          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="Search tests..."
                            className="pl-8"
                            value={testSearchQuery}
                            onChange={(e) => setTestSearchQuery(e.target.value)}
                          />
                        </div>
                      </div>

                      {filteredTestOptions.map((testItem) => (
                        <SelectItem
                          key={testItem._id}
                          value={testItem._id}
                          disabled={selectedTests.some((t, i) => i !== index && t._id === testItem._id)}
                        >
                          <div className="flex flex-col">
                            <span>{testItem.testName}</span>
                            <span className="text-xs text-muted-foreground">
                              {testItem.type} • Rs. {testItem.price} • {testItem.timeRequired}
                            </span>
                          </div>
                        </SelectItem>
                      ))}

                      {filteredTestOptions.length === 0 && (
                        <div className="py-3 text-center text-sm text-muted-foreground">
                          No tests found
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-1 pb-1">
                  <Button type="button" size="icon" variant="ghost" onClick={handleAddTest}>
                    <Plus className="w-4 h-4 text-primary" />
                  </Button>
                  {selectedTests.length > 1 && (
                    <Button type="button" size="icon" variant="ghost" onClick={() => handleRemoveTest(index)}>
                      <X className="w-4 h-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {duplicateTestError && (
            <div className="text-red-500 text-sm mt-2">{duplicateTestError}</div>
          )}
        </CardContent>

        <div className="flex pt-6 pb-3">
          <div className="ml-auto text-2xl font-extrabold text-sky-700">
            Total Payable: <span className="text-primary">Rs. {totalAmount.toFixed(2)}</span>
          </div>
        </div>


        {/* Use BillingPaymentSection Component */}
        <BillingPaymentSection
          status={status}
          setStatus={setStatus}
          paidAmount={paidAmount}
          setPaidAmount={setPaidAmount}
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
          bankName={bankName}
          setBankName={setBankName}
          discount={discount}
          setDiscount={setDiscount}
          referralDoctor={selectedDoctorId}
          setReferralDoctor={setSelectedDoctorId}
          doctors={doctors}
          methods={methods}
          cards={cards}
          isPaymentMethodDialogOpen={isPaymentMethodDialogOpen}
          setIsPaymentMethodDialogOpen={setIsPaymentMethodDialogOpen}
          fetchMethods={fetchMethods}
          showPaymentMethod={showPaymentMethod}
          setShowPaymentMethod={setShowPaymentMethod}
          searchDoctor={searchDoctor}
          setSearchDoctor={setSearchDoctor}
          showSuggestions={showSuggestions}
          setShowSuggestions={setShowSuggestions}
          filteredDoctors={filteredDoctors}
        />

        <div className="flex pt-6 pb-3">         
          <Button
            className=" ml-auto w-full md:w-auto"
            size="lg"
            onClick={handleRegisterInvoice}
            disabled={!selectedTests.some((t) => t._id) || isGenerating}
          >
            {isGenerating ? "Processing..." : (generatedInvoice ? "Update Invoice" : "Register Invoice")}
          </Button>
        </div>
      </Card>

      <InvoiceDialog
        open={showInvoice}
        onClose={handleFullClose}
        onSuccess={handleFullClose}
        patient={normalizedPatient}
        tests={selectedTests.filter(t => t._id)}
        discount={discount}
        totalAmount={totalAmount}
        invoice={generatedInvoice}
        onBackToEdit={() => setShowInvoice(false)}
      />
    </div>
  );
};

export default PatientTestSummary;
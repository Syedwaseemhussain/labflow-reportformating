import React, { useMemo, useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTestOptions } from "@labs/hooks/useTestOptions";
import InvoiceDialog from "@finances/components/InvoiceDialog";
import { useToast } from "@/components/ui/use-toast";
import { calculateAge } from "@/lib/utils";
import { X, Search } from "lucide-react";
import { usePaymentMethods } from "@finances/hooks/usePaymentMethods";
import { useBankCards } from "@finances/hooks/useBankCards";
import { useDoctorReferrals } from "@doctor-referrals/hooks/useDoctorReferrals";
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
  const { methods, fetchMethods } = usePaymentMethods();
  const { referrals: doctors } = useDoctorReferrals();

  // Invoice generation hook
  const { generateInvoice, isGenerating, setGeneratedInvoice: setHookGeneratedInvoice } =
    useInvoiceGeneration({
      onSuccess: (invoice) => {
        setGeneratedInvoice(invoice);
        setShowInvoice(true);
      }
    });

  // --- State ---
  const [selectedTests, setSelectedTests] = useState<any[]>([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [bankName, setBankName] = useState("");
  const [status, setStatus] = useState("");
  const [paidAmount, setPaidAmount] = useState(0);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | undefined>();
  const [isPaymentMethodDialogOpen, setIsPaymentMethodDialogOpen] = useState(false);
  const [searchDoctor, setSearchDoctor] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [duplicateTestError, setDuplicateTestError] = useState("");
  const [testSearchQuery, setTestSearchQuery] = useState("");
  const [filteredTests, setFilteredTests] = useState<any[]>([]);
  const [showPaymentMethod, setShowPaymentMethod] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);

  // --- Amounts ---
  const subtotal = useMemo(() => selectedTests.reduce((sum, t) => sum + (t.price || 0), 0), [selectedTests]);
  const discountAmount = useMemo(() => subtotal * (discount / 100), [subtotal, discount]);
  const totalAmount = useMemo(() => subtotal - discountAmount, [subtotal, discountAmount]);

  // refs store karne ke liye
  const optionRefs = useRef<(HTMLDivElement | null)[]>([]);

  // ✅ Auto apply default discount based on patient type
  useEffect(() => {
    if (patient) {
      if (patient.patientType === "subsidized" || patient.patientType === "charity") {
        setDiscount(patient.defaultDiscount || 0);
      } else {
        setDiscount(0); // Normal patients → No discount by default
      }
    }
  }, [patient]);


  useEffect(() => {
    if (highlightedIndex >= 0 && optionRefs.current[highlightedIndex]) {
      optionRefs.current[highlightedIndex]?.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [highlightedIndex]);

  useEffect(() => {
    if (status === "Paid") setPaidAmount(totalAmount);
    else if (status === "Unpaid") setPaidAmount(0);
  }, [status, totalAmount]);

  // Build searchable test list
  useEffect(() => {
    const allTests: any[] = [];
    testTypes.forEach(type => {
      (testNames[type] || []).forEach((test: any) => {
        allTests.push({ ...test, type, displayName: `${test.testName} (${type})` });
      });
    });
    // sort alphabetically
    allTests.sort((a, b) => a.testName.localeCompare(b.testName));
    setFilteredTests(allTests);
  }, [testTypes, testNames]);

  // Keep invoice state synced
  useEffect(() => {
    if (generatedInvoice) setHookGeneratedInvoice(generatedInvoice);
  }, [generatedInvoice, setHookGeneratedInvoice]);

  // Filtered test list
  const filteredTestOptions = useMemo(() => {
    if (!testSearchQuery) {
      return filteredTests.filter(
        test => !selectedTests.some(sel => sel._id === test._id)
      );
    }
    const query = testSearchQuery.toLowerCase();
    return filteredTests
      .filter(test =>
        (test.displayName.toLowerCase().includes(query) ||
          test.testName.toLowerCase().includes(query) ||
          test.type.toLowerCase().includes(query)) &&
        !selectedTests.some(sel => sel._id === test._id)   // ✅ exclude already selected
      );
  }, [testSearchQuery, filteredTests, selectedTests]);


  const filteredDoctors = useMemo(() =>
    doctors.filter(doctor => doctor.doctorName.toLowerCase().includes(searchDoctor.toLowerCase())),
    [doctors, searchDoctor]
  );

  // --- Handlers ---
  const handleQuickAddTest = (testItem: any) => {
    const isDuplicate = selectedTests.some((t) => t._id === testItem._id);
    if (isDuplicate) {
      setDuplicateTestError("Cannot add the same test multiple times");
      return;
    }
    setSelectedTests((prev) => [
      ...prev,
      {
        type: testItem.type,
        name: testItem.testName,
        price: testItem.price || 0,
        timeRequired: testItem.timeRequired || "N/A",
        _id: testItem._id,
      },
    ]);
    setDuplicateTestError("");
    setTestSearchQuery("");
    setHighlightedIndex(-1);
  };

  const handleRemoveTest = (index: number) => {
    setSelectedTests((prev) => prev.filter((_, i) => i !== index));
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

  // --- UI ---
  return (
    <div className="space-y-6 px-4 sm:px-6 md:px-8 py-4 dark:bg-gray-900 dark:text-white">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold dark:text-white">Patient Test Summary</h2>
      </div>

      <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
        {/* Patient Details */}
        <CardHeader>
          <CardTitle className="dark:text-white">Patient Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 dark:text-gray-200">
            <p><strong className="dark:text-gray-300">Patient ID:</strong> {normalizedPatient.patientId}</p>
            <p><strong className="dark:text-gray-300">Name:</strong> {normalizedPatient.fullName}</p>
            <p><strong className="dark:text-gray-300">Age:</strong> {normalizedPatient.age}</p>
            <p><strong className="dark:text-gray-300">Gender:</strong> {normalizedPatient.gender.charAt(0).toUpperCase() + normalizedPatient.gender.slice(1)}</p>
            <p><strong className="dark:text-gray-300">Contact:</strong> {normalizedPatient.contactNumber}</p>
          </div>
        </CardContent>

        {/* Assign Tests */}
        <CardHeader>
          <CardTitle className="dark:text-white">Assign Tests</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Global Search Bar */}
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground dark:text-gray-400" />
            <Input
              placeholder="Search and use Enter/Arrow keys to add test..."
              className="pl-8 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
              value={testSearchQuery}
              onChange={(e) => {
                setTestSearchQuery(e.target.value);
                setHighlightedIndex(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setHighlightedIndex((prev) =>
                    prev < filteredTestOptions.length - 1 ? prev + 1 : prev
                  );
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  if (highlightedIndex >= 0) {
                    handleQuickAddTest(filteredTestOptions[highlightedIndex]);
                  }
                }
              }}
            />

            {/* Suggestions dropdown */}
            {testSearchQuery && filteredTestOptions.length > 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 border dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
                {filteredTestOptions.map((testItem, idx) => (
                  <div
                    key={testItem._id}
                    ref={(el) => (optionRefs.current[idx] = el)}
                    className={`px-3 py-2 cursor-pointer rounded-sm ${idx === highlightedIndex
                      ? "bg-blue-100 dark:bg-gray-600 text-accent-foreground"
                      : "hover:bg-gray-100 dark:hover:bg-gray-600"
                      }`}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    onClick={() => handleQuickAddTest(testItem)}
                  >
                    <p className="font-medium dark:text-white">{testItem.testName}</p>
                    <p className="text-xs text-muted-foreground dark:text-gray-400">
                      {testItem.type} • Rs. {testItem.price} • {testItem.timeRequired}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* No results */}
            {testSearchQuery && filteredTestOptions.length === 0 && (
              <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 border dark:border-gray-600 rounded-md shadow-lg p-2 text-sm text-muted-foreground dark:text-gray-400">
                No tests found
              </div>
            )}
          </div>

          {/* Selected Tests */}
          {selectedTests.map((test, index) => (
            <div key={test._id || index} className="grid grid-cols-1 gap-4 border dark:border-gray-600 p-3 rounded-md bg-gray-50 dark:bg-gray-700/50">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-medium dark:text-white">{test.name}</p>
                  <p className="text-sm text-muted-foreground dark:text-gray-400">
                    {test.type} • Rs. {test.price} • {test.timeRequired}
                  </p>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => handleRemoveTest(index)}
                  className="dark:text-gray-400 dark:hover:text-white"
                >
                  <X className="w-4 h-4 text-destructive dark:text-red-400" />
                </Button>
              </div>
            </div>
          ))}

          {duplicateTestError && (
            <div className="text-red-500 dark:text-red-400 text-sm mt-2">{duplicateTestError}</div>
          )}
        </CardContent>

        {/* Totals */}
        <div className="flex pt-6 pb-3">
          <div className="ml-auto text-2xl font-extrabold text-sky-700 dark:text-blue-400">
            Total Payable: <span className="text-primary dark:text-blue-300">Rs. {totalAmount.toFixed(2)}</span>
          </div>
        </div>

        {/* Billing & Payment */}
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
          searchDoctor={searchDoctor}
          setSearchDoctor={setSearchDoctor}
          doctors={doctors}
          methods={methods}
          cards={cards}
          isPaymentMethodDialogOpen={isPaymentMethodDialogOpen}
          setIsPaymentMethodDialogOpen={setIsPaymentMethodDialogOpen}
          fetchMethods={fetchMethods}
          showPaymentMethod={showPaymentMethod}
          setShowPaymentMethod={setShowPaymentMethod}
          showSuggestions={showSuggestions}
          setShowSuggestions={setShowSuggestions}
          filteredDoctors={filteredDoctors}
        />

        {/* Register Invoice */}
        <div className="flex pt-6 pb-3">
          <Button
            className="ml-auto w-full md:w-auto"
            size="lg"
            onClick={handleRegisterInvoice}
            disabled={!selectedTests.some((t) => t._id) || isGenerating}
          >
            {isGenerating ? "Processing..." : (generatedInvoice ? "Update Invoice" : "Register Invoice")}
          </Button>
        </div>
      </Card>

      {/* Invoice Preview */}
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
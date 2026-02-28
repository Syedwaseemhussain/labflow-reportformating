import React, { useMemo, useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useTestOptions } from "@/modules/labs/hooks/useTestOptions";
import InvoiceDialog from "@/modules/finances/components/InvoiceDialog";
import { useToast } from "@/components/ui/use-toast";
import { calculateAge } from "@/lib/utils";
import { X, Search, Package2 } from "lucide-react";
import { usePaymentMethods } from "@/modules/finances/hooks/usePaymentMethods";
import { useBankCards } from "@/modules/finances/hooks/useBankCards";
import { useDoctorReferrals } from "@doctor-referrals/hooks/useDoctorReferrals";
import { useInvoiceGeneration } from "@/modules/patients/hooks/useInvoiceGeneration";
import BillingPaymentSection from "@/modules/patients/components/BillingPaymentSection";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { calculateInvoiceAmounts } from "@/modules/finances/hooks/invoiceCalculations";
import { useLabFormat } from "@/hooks/useLabFormat";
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
  // generatedInvoice: any;
  // setGeneratedInvoice: (invoice: any) => void;
  showInvoice: boolean;
  setShowInvoice: (show: boolean) => void;
  setStep: (step: number) => void;
  setRegisteredPatient: (patient: any) => void;
  setIsAddDialogOpen: (isOpen: boolean) => void;
}

const PatientTestSummary: React.FC<PatientTestSummaryProps> = ({
  patient,
  onSuccess,
  // generatedInvoice,
  // setGeneratedInvoice,
  // showInvoice,
  // setShowInvoice,
  setStep,
  setRegisteredPatient,
  setIsAddDialogOpen,
}) => {
  const { user } = useAuth();
  const labId = user?.labId;
  const { toast } = useToast();
  const { testTypes, testNames } = useTestOptions();
  const { cards } = useBankCards();
  const { methods, fetchMethods } = usePaymentMethods();
  const { referrals: doctors } = useDoctorReferrals();
  const [showInvoice, setShowInvoice] = useState(false);


  // Invoice generation hook
  const { generateInvoice, isGenerating, generatedInvoice, resetInvoice } = useInvoiceGeneration({
    onSuccess: (invoice) => {
      setShowInvoice(true);

      // ✅ Sync selectedTests with backend response
      if (invoice?.tests) {
        setSelectedTests(
          invoice.tests.map((t: any) => ({
            _id: t.test,                 // catalog id
            name: t.testName,
            price: t.price,
            patientTestId: t._id,        // ✅ THIS IS CRITICAL
            type: t.type,
            timeRequired: t.timeRequired,
          }))
        );
      }
    },
  });


  // --- State ---
  const [selectedTests, setSelectedTests] = useState<any[]>([]);
  const [discount, setDiscount] = useState(0);
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [fixedDiscount, setFixedDiscount] = useState(0);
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
  const { sampleCollectionMode } = useLabFormat();
  const [sampleCollectionType, setSampleCollectionType] =
    useState<"lab" | "outside" | "home">("lab");

  const hasSampleBasedTest = selectedTests.some(
    (t) => t.type?.toLowerCase() !== "radiology"
  );;

  // test + healthpack (selection mode)
  type SelectionMode = "tests" | "packages";

  const [selectionMode, setSelectionMode] = useState<SelectionMode>("tests");

  // package list + selected package
  const [packages, setPackages] = useState<any[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string>("");
  const [appliedPackage, setAppliedPackage] = useState<any | null>(null);

  // refs store karne ke liye
  const optionRefs = useRef<(HTMLDivElement | null)[]>([]);

  // ✅ FIX: Use calculateInvoiceAmounts for consistent pricing
  const pricing = useMemo(() => {
    return calculateInvoiceAmounts({
      tests: selectedTests,
      discountType,
      discount,
      fixedDiscount,
      invoice: generatedInvoice,
      appliedPackage,
      selectionMode,
    });
  },
    [selectedTests, discountType, discount, fixedDiscount, generatedInvoice, appliedPackage, selectionMode,]
  );

  const filteredPackageOptions = useMemo(() => {
    if (!testSearchQuery) return packages;

    const q = testSearchQuery.toLowerCase();

    return packages.filter(pkg =>
      (pkg.name || "").toLowerCase().includes(q)
    );
  }, [packages, testSearchQuery]);

  //----- fetch health packages------
  useEffect(() => {
    const fetchPackages = async () => {
      if (!labId) return;
      setPackagesLoading(true);
      try {
        const res = await apiClient.get(`/lab-tests/health-packages`);
        // console.log(res.data);
        setPackages(res.data || []);
      } catch (e) {
        console.error(e);
        toast({ title: "Failed to load health packages", variant: "destructive" });
      } finally {
        setPackagesLoading(false);
      }
    };

    fetchPackages();
  }, [labId, toast]);

  const handleApplyPackage = (pkg: any) => {
    setAppliedPackage(pkg);
    setSelectedPackageId(pkg._id);

    setSelectedTests([]);

    const pkgTests = (pkg.testIds || []).map((t: any) => ({
      type: t.testCategory || "Package",
      name: t.testName,
      price: 0,
      isFromPackage: true,
      timeRequired: "N/A",
      _id: t._id,
    }));

    setSelectedTests(pkgTests);
    setDiscount(0);
    setTestSearchQuery("");
    setHighlightedIndex(-1);
  };

  const handleClearPackage = () => {
    setAppliedPackage(null);
    setSelectedPackageId("");
    setSelectedTests([]);
    setDiscount(0);
  };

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
    if (status === "Paid") {
      setPaidAmount(pricing.total);
    } else if (status === "Unpaid") {
      setPaidAmount(0);
    }
    else if (status === "Partially Paid") {
      // Cap at total, but don't force change
      setPaidAmount(prev => Math.min(prev, pricing.total));
    }
  }, [status, pricing.total]);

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
        !selectedTests.some(sel => sel._id === test._id)
      );
  }, [testSearchQuery, filteredTests, selectedTests]);

  const invoiceTests = useMemo(() => {
    return selectedTests;
  }, [selectedTests]);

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

    // ✅ Validate Billing
    if (status === "Paid" && Math.abs(paidAmount - pricing.total) > 0.01) { // Use pricing.total (rounded)
      toast({ title: `Full payment required (Rs. ${pricing.total})`, variant: "destructive" });
      return;
    }
    if (status === "Partially Paid" && (paidAmount <= 0 || paidAmount >= pricing.total)) {
      toast({ title: `Enter partial amount less than Rs. ${pricing.total}`, variant: "destructive" });
      return;
    }
    if (!status) {
      toast({ title: "Payment status is required", variant: "destructive" });
      return;
    }

    try {
      await generateInvoice({
        patientId: patient._id,
        tests: invoiceTests.filter(t => t._id),

        discountType,
        discount: discountType === "percentage" ? discount : 0,
        fixedDiscount: discountType === "fixed" ? fixedDiscount : 0,

        paymentStatus: status || "Unpaid",
        paymentMethod: paymentMethod || "Cash",
        bankName: bankName || "",
        paidAmount: paidAmount || 0,
        totalAmount: pricing.total,

        selectedDoctorId: selectedDoctorId || undefined,
        referredByName: searchDoctor || "",

        sampleCollectionType: hasSampleBasedTest ? sampleCollectionType : undefined,

        packageMeta:
          selectionMode === "packages" && appliedPackage
            ? {
              packageId: appliedPackage._id,
              packageName: appliedPackage.name,
              packagePrice: appliedPackage.finalPrice,
            }
            : undefined,
      });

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
          <div className="flex gap-2 mb-3">
            {/* <Button
              type="button"
              variant={selectionMode === "tests" ? "default" : "outline"}
              onClick={() => {
                setSelectionMode("tests");
                handleClearPackage();
              }}
            >
              Lab Tests
            </Button>

            <Button
              type="button"
              variant={selectionMode === "packages" ? "default" : "outline"}
              onClick={() => {
                setSelectionMode("packages");
                setTestSearchQuery("");
                setHighlightedIndex(0);
              }}
            >
              <Package2 className="w-4 h-4 mr-2" /> Health Packages
            </Button> */}
          </div>

          {/* Global Search Bar */}
          <div className="relative">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground dark:text-gray-400" />
            <Input
              placeholder={
                selectionMode === "tests"
                  ? "Search lab tests..."
                  : "Search health packages..."
              }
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

                  if (selectionMode === "tests") {
                    const test = filteredTestOptions[highlightedIndex];
                    if (test) handleQuickAddTest(test);
                  }

                  if (selectionMode === "packages") {
                    const pkg = filteredPackageOptions[highlightedIndex];
                    if (pkg) handleApplyPackage(pkg);
                  }
                }
              }}
            />

            {/* Suggestions dropdown */}
            {selectionMode === "tests" &&
              testSearchQuery &&
              filteredTestOptions.length > 0 && (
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

            {/* ---- Health Packages---- */}
            {selectionMode === "packages" &&
              testSearchQuery &&
              filteredPackageOptions.length > 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 border dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {filteredPackageOptions.map((pkg, idx) => (
                    <div
                      key={pkg._id}
                      ref={(el) => (optionRefs.current[idx] = el)}
                      className={`px-3 py-2 cursor-pointer rounded-sm ${idx === highlightedIndex
                        ? "bg-blue-100 dark:bg-gray-600 text-accent-foreground"
                        : "hover:bg-gray-100 dark:hover:bg-gray-600"
                        }`}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleApplyPackage(pkg)}
                    >
                      <p className="font-medium dark:text-white">{pkg.name}</p>
                      <p className="text-xs text-muted-foreground dark:text-gray-400">
                        {(pkg.testIds?.length || 0)} tests • Rs. {pkg.finalPrice}
                      </p>
                    </div>
                  ))}
                </div>
              )}

            {/* No results */}
            {selectionMode === "tests" &&
              testSearchQuery &&
              filteredTestOptions.length === 0 && (
                <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-700 border dark:border-gray-600 rounded-md shadow-lg p-2 text-sm text-muted-foreground dark:text-gray-400">
                  No tests found
                </div>
              )}
          </div>

          {selectionMode === "packages" && appliedPackage && (
            <div className="mt-2 flex items-center justify-between gap-3">
              <div className="text-lg font-bold text-gray-900 dark:text-white">
                {appliedPackage.name}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleClearPackage}
              >
                Remove Package
              </Button>
            </div>
          )}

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
                {!(selectionMode === "packages" && appliedPackage) && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    onClick={() => handleRemoveTest(index)}
                    className="dark:text-gray-400 dark:hover:text-white"
                  >
                    <X className="w-4 h-4 text-destructive dark:text-red-400" />
                  </Button>
                )}
              </div>
            </div>
          ))}

          {duplicateTestError && (
            <div className="text-red-500 dark:text-red-400 text-sm mt-2">{duplicateTestError}</div>
          )}
        </CardContent>

        {/* ✅ FIX: Use pricing object instead of manual calculation */}
        <div className="flex pt-6 pb-3">
          <div className="ml-auto text-2xl font-extrabold text-sky-700 dark:text-blue-400">
            Total Payable: <span className="text-primary dark:text-blue-300">Rs. {pricing.total.toFixed(2)}</span>
          </div>
        </div>

        {/* Sample Collection */}

        {sampleCollectionMode === "basic" && selectedTests.length > 0 && hasSampleBasedTest && (
          <div className="border rounded-xl p-4 bg-gray-50 dark:bg-gray-800 mt-4">
            <h3 className="text-sm font-semibold mb-3">
              Sample Collection
            </h3>

            <div className="flex gap-3">
              {[
                { value: "lab", label: "Collected at Lab" },
                { value: "outside", label: "Collected Outside" },
                { value: "home", label: "Home Collection" },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSampleCollectionType(option.value)}
                  className={`px-4 py-2 rounded-lg border text-sm transition
            ${sampleCollectionType === option.value
                      ? "bg-primary text-white border-green-500"
                      : "bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600"
                    }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}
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
          subtotal={pricing.subtotal}
          discountType={discountType}
          setDiscountType={setDiscountType}
          fixedDiscount={fixedDiscount}
          setFixedDiscount={setFixedDiscount}
          disableDiscount={selectionMode === "packages"}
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

      {/* ✅ FIX: Pass correct props to InvoiceDialog */}
      <InvoiceDialog
        open={showInvoice}
        onClose={handleFullClose}
        onSuccess={handleFullClose}
        patient={normalizedPatient}
        tests={invoiceTests.filter(t => t._id)}
        invoice={generatedInvoice}
        onBackToEdit={() => setShowInvoice(false)}
        appliedPackage={appliedPackage}
        selectionMode={selectionMode}
      />
    </div>
  );
};

export default PatientTestSummary;
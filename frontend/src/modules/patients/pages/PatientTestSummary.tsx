// PatientTestSummary.tsx
import React, { useMemo, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTestOptions } from "@labs/hooks/useTestOptions";
import InvoiceDialog from "@finances/components/InvoiceDialog";
import { useToast, useErrorToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/lib/api";
import { calculateAge } from "@/lib/utils";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
import { useNavigate } from "react-router-dom";
import PaymentMethodsView from "@finances/components/PaymentMethodsView";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getLabDayRange } from "@/lib/dateUtils";
import { useLabFormat } from "@/hooks/useLabFormat";

// --- Age helpers (DOB or birthYear) ---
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

function computeAgeLabel(dobLike?: any, birthYear?: number): string {
  const dob = normalizeDob(dobLike);
  if (dob) return calculateAge(dob); // your util returns "x days/months/years"
  if (typeof birthYear === "number" && birthYear > 0) {
    const years = new Date().getFullYear() - birthYear;
    return `${years} ${years === 1 ? "year" : "years"}`;
  }
  return "N/A";
}


const PatientTestSummary = ({
  patient, onBack, onSuccess, generatedInvoice,
  setGeneratedInvoice, showInvoice, setShowInvoice,
  setStep, setRegisteredPatient, setIsAddDialogOpen, }) => {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const { showError } = useErrorToast();
  const { testTypes, testCategories, testNames, testDetailsMap } = useTestOptions();
  const { cards } = useBankCards();
  const { settings } = useLabFormat();
  const labTimezone = settings?.timeZone || "Asia/Karachi";
  const todayLabRange = getLabDayRange(new Date(), labTimezone);

  const [selectedTests, setSelectedTests] = useState([
    { type: "", category: "", name: "", price: 0, timeRequired: "" },
  ]);
  const [discount, setDiscount] = useState(0);
  const { methods, loading, fetchMethods } = usePaymentMethods();
  const [paymentMethod, setPaymentMethod] = useState("");
  const [bankName, setBankName] = useState("");
  const [status, setStatus] = useState(""); // Empty by default
  const [isRegistering, setIsRegistering] = useState(false);
  const [paidAmount, setPaidAmount] = useState(0);
  //const [showInvoice, setShowInvoice] = useState(false);
  //const [generatedInvoice, setGeneratedInvoice] = useState(null);
  const [showPaymentMethod, setShowPaymentMethod] = useState(false);
  const { referrals: doctors } = useDoctorReferrals();
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | undefined>();
  const navigate = useNavigate();
  const [isPaymentMethodDialogOpen, setIsPaymentMethodDialogOpen] = useState(false);
  const [searchDoctor, setSearchDoctor] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [duplicateTestError, setDuplicateTestError] = useState("");
  const [testSearchQuery, setTestSearchQuery] = useState(""); // For test search
  const [filteredTests, setFilteredTests] = useState([]); // Combined test list for search

  // Create a combined list of all tests for search
  useEffect(() => {
    const allTests = [];
    testTypes.forEach(type => {
      (testNames[type] || []).forEach(test => {
        allTests.push({
          ...test,
          type,
          displayName: `${test.testName} (${type})`,
        });
      });
    });
    setFilteredTests(allTests);
  }, [testTypes, testNames]);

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

  React.useEffect(() => {
    if (selectedDoctorId) setShowSuggestions(false);
  }, [selectedDoctorId]);

  const filteredDoctors = doctors.filter((doctor) =>
    doctor.doctorName.toLowerCase().includes(searchDoctor.toLowerCase())
  );

  const handleTestChange = (index, field, value) => {
    const updated = [...selectedTests];

    if (field === "test") {
      // Handle when a test is selected from the combined dropdown
      const selectedTest = filteredTestOptions.find(t => t._id === value);
      if (selectedTest) {
        updated[index] = {
          ...updated[index],
          type: selectedTest.type,
          name: selectedTest.testName,
          price: selectedTest.price || 0,
          timeRequired: selectedTest.timeRequired || "N/A",
          _id: selectedTest._id,
        };
      }
      setDuplicateTestError("");
    } else if (field === "name" && value) {
      const details = testDetailsMap[value];

      // Check for duplicate test
      const isDuplicate = updated.some((t, i) =>
        i !== index && t.name === value
      );

      if (isDuplicate) {
        setDuplicateTestError("Cannot add the same test multiple times");
        return;
      }

      updated[index] = {
        ...updated[index],
        name: value,
        price: details?.price || 0,
        timeRequired: details?.timeRequired || "N/A",
        _id: details?._id || null,
      };
      setDuplicateTestError("");
    } else {
      updated[index][field] = value;
    }

    setSelectedTests(updated);
  };

  const handleAddTest = () => {
    setSelectedTests([...selectedTests, { type: "", category: "", name: "", price: 0, timeRequired: "" }]);
    setDuplicateTestError("");
    setTestSearchQuery("");
  };

  const handleRemoveTest = (index) => {
    const updated = [...selectedTests];
    updated.splice(index, 1);
    setSelectedTests(updated);
    setDuplicateTestError("");
  };

  const subtotal = useMemo(
    () => selectedTests.reduce((sum, t) => sum + (t.price || 0), 0),
    [selectedTests]
  );
  const discountAmount = useMemo(
    () => subtotal * (discount / 100),
    [subtotal, discount]
  );
  const totalAmount = useMemo(
    () => subtotal - discountAmount,
    [subtotal, discountAmount]
  );

  const handleSubmitToBackend = async () => {
    // Validate payment status
    if (!status) {
      toast({
        title: "Payment Status Required",
        description: "Please select a payment status before proceeding.",
        variant: "destructive",
      });
      return;
    }

    // Check if any test is selected
    if (!selectedTests.some(t => t._id)) {
      toast({
        title: "No Tests Selected",
        description: "Please add at least one test to proceed.",
        variant: "destructive",
      });
      return;
    }

    // Check for duplicate tests
    const testIds = selectedTests.filter(t => t._id).map(t => t._id);
    const uniqueTestIds = new Set(testIds);

    if (testIds.length !== uniqueTestIds.size) {
      toast({
        title: "Duplicate Tests Detected",
        description: "Please remove duplicate tests before proceeding.",
        variant: "destructive",
      });
      return;
    }

    if (status === "Partially Paid" && (!paidAmount || isNaN(paidAmount) || paidAmount <= 0)) {
      toast({
        title: "Invalid Paid Amount",
        description: "Please enter a valid amount for partial payment.",
        variant: "destructive",
      });
      return;
    }

    try {
      const testPayloads = selectedTests
        .filter((test) => test._id && test.price)
        .map((test) => ({
          test: test._id,
          testName: test.name,
          price: test.price,
          visitDate: todayLabRange.start,
          referredDoctorId: selectedDoctorId || undefined,
          referredByName: (!selectedDoctorId && searchDoctor) ? searchDoctor : undefined,
          
        }));console.log(testPayloads);

      let response;
      if (generatedInvoice && generatedInvoice._id) {
        // --- PATCH for update ---
        response = await apiClient.patch(
          `/invoices/${generatedInvoice._id}`,
          {
            patientId: patient._id,
            tests: testPayloads,
            discount: discount ?? 0,
            paymentStatus: status,
            paymentMethod,
            bankName,
            paidAmount:
              status === "Paid"
                ? totalAmount
                : status === "Partially Paid"
                  ? Number(paidAmount)
                  : 0,

          },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      } else {
        // --- POST for create ---
        response = await apiClient.post(
          "/invoices/create",
          {
            patientId: patient._id,
            tests: testPayloads,
            discount: discount ?? 0,
            paymentStatus: status,
            paymentMethod,
            bankName,
            paidAmount:
              status === "Paid"
                ? totalAmount
                : status === "Partially Paid"
                  ? Number(paidAmount)
                  : 0,

          },
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      }


      const { invoice, accessPin } = response.data;
      setGeneratedInvoice({ ...invoice, accessPin });

      toast({
        title: (generatedInvoice && generatedInvoice._id) ? "Invoice Updated" : "Invoice Registered",
        description: `Invoice #: ${invoice.invoiceNumber}`,
      });

      setShowInvoice(true);
    } catch (error) {
      const msg = error?.response?.data?.message || "";

      if (msg.includes("E11000 duplicate key error") || msg.includes("already assigned")) {
        toast({
          title: "Duplicate Test Detected",
          description: "One or more tests have already been assigned today.",
          variant: "destructive",
        });
      } else {
        showError("Test Registration Failed", error);
      }
    }
  }; 

  const handleInvoiceClose = () => {
    setShowInvoice(false);
    onSuccess?.();
  };
  const handleBackToEdit = () => {
    setShowInvoice(false);  // ✅ InvoiceDialog close karo
    setStep(2);             // ✅ Wapas PatientTestSummary pe jao
  };
  const handleFullClose = () => {
    setShowInvoice(false);
    setStep(1);
    setRegisteredPatient(null);
    setIsAddDialogOpen(false);
    onSuccess?.();
  };



  const onRegisterInvoice = async () => {
    if (!selectedTests.some((t) => t._id)) {
      toast({ title: "Add test please!", variant: "destructive" });
      return;
    }

    await handleSubmitToBackend();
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

        <CardHeader>
          <CardTitle>Assign Tests</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">


          {selectedTests.map((test, index) => (
            <div key={index} className="grid grid-cols-1 gap-4 border p-3 rounded-md">
              <div>
                <div className="flex flex-wrap items-end gap-2">
                  <div className="flex-1">
                    <Label>Test</Label>
                    <Select
                      value={test._id}
                      onValueChange={(val) => handleTestChange(index, "test", val)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Test" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60 overflow-y-auto">
                        {/* Search within dropdown */}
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
                            disabled={selectedTests.some((t, i) =>
                              i !== index && t._id === testItem._id
                            )}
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
            </div>
          ))}

          {duplicateTestError && (
            <div className="text-red-500 text-sm mt-2">
              {duplicateTestError}
            </div>
          )}
        </CardContent>

        <CardHeader><CardTitle>Billing & Payment</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <Label className="font-medium">Payment Status</Label>
              <RadioGroup
                value={status}
                onValueChange={(val) => {
                  setStatus(val);
                  setShowPaymentMethod(val === "Paid" || val === "Partially Paid");
                }}
                className="flex flex-wrap gap-4 sm:gap-6"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="Paid" id="paid" />
                  <label htmlFor="paid">Paid</label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="Unpaid" id="unpaid" />
                  <label htmlFor="unpaid">Unpaid</label>
                </div>

                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="Partially Paid" id="partially" />
                  <label htmlFor="partially">Partially Paid</label>
                </div>
              </RadioGroup>

              {status === "Partially Paid" && (
                <div>
                  <Label className="block mb-1 font-medium">Amount Received</Label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="Enter amount"
                    value={paidAmount === 0 ? "" : paidAmount}
                    onChange={(e) => setPaidAmount(Number(e.target.value))}
                  />
                </div>
              )}

              {showPaymentMethod && (
                <>
                  <div>
                    <Label className="block mb-1 font-medium">Payment Method</Label>
                    {methods.filter((m) => m.isActive).length === 0 ? (
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">No Payment Methods found.</p>
                        <button
                          className="text-blue-600 underline text-sm"
                          onClick={() => setIsPaymentMethodDialogOpen(true)}
                        >
                          ➕ Add Payment Method
                        </button>
                      </div>
                    ) : (
                      <select
                        className="w-full border px-3 py-2 rounded-md radix-select-content"
                        value={paymentMethod}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPaymentMethod(val);
                          if (val !== "Card/Bank") setBankName("");
                        }}
                      >
                        <option value="">Select method</option>
                        {methods.filter((m) => m.isActive).map((m) => (
                          <option key={m._id} value={m.name}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {paymentMethod === "Bank" && cards.some((c) => c.isActive) && (
                    <div>
                      <Label className="block mb-2 font-medium">Bank Name</Label>
                      {cards.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Loading bank cards...</p>
                      ) : (
                        <select
                          className="w-full border px-3 py-2 rounded-md radix-select-content"
                          value={bankName}
                          onChange={(e) => {
                            const selected = e.target.value;
                            setBankName(selected);
                            const matched = cards.find((c) => c.bankName === selected && c.isActive);
                            setDiscount(matched?.discountPercentage || 0);
                          }}
                        >
                          <option value="">Select bank</option>
                          {cards.filter((c) => c.isActive).map((card) => (
                            <option key={card._id} value={card.bankName}>
                              {card.bankName} ({card.discountPercentage}%)
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            <Dialog open={isPaymentMethodDialogOpen} onOpenChange={setIsPaymentMethodDialogOpen}>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add Payment Method</DialogTitle>
                </DialogHeader>
                <PaymentMethodsView
                  mode="dialog-only"
                  onSuccess={fetchMethods}
                />
              </DialogContent>
            </Dialog>

            <div className="space-y-4 pt-1 flex flex-col justify-end h-full">
              <div>
                <Label className="block mb-1 font-medium">Discount %</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="Discount"
                  value={discount === 0 ? "" : discount}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDiscount(val === "" ? undefined : Number(val));
                  }}

                />
              </div>

              <div className="space-y-2 radix-select-content">
                <label className="text-sm font-medium radix-select-content">Referral Doctor</label>
                <Input
                  placeholder="Search or type doctor name"
                  value={searchDoctor}
                  onChange={(e) => {
                    setSearchDoctor(e.target.value);
                    setShowSuggestions(true);
                    setSelectedDoctorId("");
                  }}
                />

                {searchDoctor && filteredDoctors.length > 0 && showSuggestions && selectedDoctorId === "" && (
                  <div className="border p-2 rounded-md bg-white shadow-md max-h-48 overflow-y-auto radix-select-content">
                    {filteredDoctors.map((doctor) => (
                      <div
                        key={doctor._id}
                        className="p-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => {
                          setSelectedDoctorId(doctor._id);
                          setSearchDoctor(doctor.doctorName);
                          setShowSuggestions(false);
                        }}
                      >
                        {doctor.doctorName} ({doctor.specialization})
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-10 space-y-3">
                <div className="text-xl font-bold text-primary">
                  Total Payable: Rs. {totalAmount}
                </div>
                <Button
                  className="w-full md:w-auto"
                  size="lg"
                  onClick={onRegisterInvoice}
                  disabled={!selectedTests.some((t) => t._id)} // Prevent click if empty
                >
                  {generatedInvoice ? "Update Invoice" : "Register Invoice"}
                </Button>
              </div>
            </div>
          </div>

          <InvoiceDialog
            open={showInvoice}
            onClose={handleFullClose}
            onBackToEdit={handleBackToEdit}
            onSuccess={handleFullClose}
            patient={normalizedPatient}
            tests={selectedTests}
            discount={discount}
            totalAmount={totalAmount}
            invoice={generatedInvoice}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default PatientTestSummary;
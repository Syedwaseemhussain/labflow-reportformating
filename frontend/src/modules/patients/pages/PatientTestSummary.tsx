// PatientTestSummary.tsx
// This component displays the test assignment and invoice summary for a patient after registration.
// It handles test selection, pricing, payment summary, and final invoice generation.

import React, { useMemo, useState } from "react";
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
import { Plus, X } from "lucide-react";
import { usePaymentMethods } from "@finances/hooks/usePaymentMethods";
import { useBankCards } from "@finances/hooks/useBankCards";
import { useDoctorReferrals } from "@doctor-referrals/hooks/useDoctorReferrals";
import { PaymentMethodDropdown } from "@finances/components/PaymentMethodDropdown";
import { useNavigate } from "react-router-dom";
import PaymentMethodsView from "@finances/components/PaymentMethodsView";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";



const PatientTestSummary = ({ patient, onBack, onSuccess }) => {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const { showError } = useErrorToast();
  const { testTypes, testCategories, testNames, testDetailsMap } = useTestOptions();
   const { cards } = useBankCards();
//console.log("🧪 Dynamic Departments:", testTypes);
//console.log("🪪 Token:", token);
///console.log("💳 Bank Cards:", cards);


  const [selectedTests, setSelectedTests] = useState([
    { type: "", category: "", name: "", price: 0, timeRequired: "" },
  ]);
  const [discount, setDiscount] = useState(0);
  const { methods, loading, fetchMethods, } = usePaymentMethods(); // ✅ Central source se fetch hoga
  const [paymentMethod, setPaymentMethod] = useState("");
  const [bankName, setBankName] = useState("");
  const [status, setStatus] = useState("");
  const [paidAmount, setPaidAmount] = useState(0);
  const [showInvoice, setShowInvoice] = useState(false);
  const [generatedInvoice, setGeneratedInvoice] = useState(null);
  const [showPaymentMethod, setShowPaymentMethod] = useState(false);
  const { referrals: doctors } = useDoctorReferrals();
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | undefined>();
  const navigate = useNavigate();
  const [isPaymentMethodDialogOpen, setIsPaymentMethodDialogOpen] = useState(false);
  const [searchDoctor, setSearchDoctor] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  React.useEffect(() => {
    if (selectedDoctorId) setShowSuggestions(false);
  }, [selectedDoctorId]);



  const filteredDoctors = doctors.filter((doctor) =>
    doctor.doctorName.toLowerCase().includes(searchDoctor.toLowerCase())
  );


  const handleTestChange = (index, field, value) => {
    const updated = [...selectedTests];

    if (field === "type") {
      const defaultCategory = testCategories?.[value]?.[0] || "";
      updated[index] = {
        ...updated[index],
        type: value,
        category: defaultCategory, // ✅ store category silently
        name: "",
        price: 0,
        timeRequired: "",
      };
    } else if (field === "name" && value) {
      const details = testDetailsMap[value];
      updated[index] = {
        ...updated[index],
        name: value,
        price: details?.price || 0,
        timeRequired: details?.timeRequired || "N/A",
        _id: details?._id || null,
      };
    } else {
      updated[index][field] = value;
    }

    setSelectedTests(updated);
  };


  const handleAddTest = () => {
    setSelectedTests([...selectedTests, { type: "", category: "", name: "", price: 0, timeRequired: "" }]);
  };

  const handleRemoveTest = (index) => {
    const updated = [...selectedTests];
    updated.splice(index, 1);
    setSelectedTests(updated);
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
    try {
      if (
        status === "Partially Paid" &&
        (!paidAmount || isNaN(paidAmount) || paidAmount <= 0)
      ) {
        toast({
          title: "Invalid Paid Amount",
          description: "Please enter a valid amount for partial payment.",
          variant: "destructive",
        });
        return;
      }


 // Apply discount per test at runtime
    const discountValue = discount || 0; // This comes from your state, set by UI or card select etc.
    const discountedTests = selectedTests.map(test => {
      if (test.price && test._id) {
        // Calculate discounted price
        const discountedPrice = Math.round(test.price * (1 - discountValue / 100));
        return {
          ...test,
          price: discountedPrice,
          originalPrice: test.price, // Optional, for reporting
        };
      }
      // For unselected tests, just keep as is
      return { ...test, originalPrice: test.price || 0 };
    });

    const testPayloads = discountedTests
      .filter((test) => test._id && test.price)
      .map((test) => ({
        test: test._id,
        testName: test.name,
        price: test.price,               // Discounted price (MAIN)
        originalPrice: test.originalPrice, // Gross price (OPTIONAL)
        visitDate: new Date().toDateString(),
        referredDoctorId: selectedDoctorId || undefined,
      }));

      if (!testPayloads.length) {
        toast({
          title: "No Tests Selected",
          description: "Please add at least one test to proceed.",
          variant: "destructive",
        });
        return;
      }

      const response = await apiClient.post(
        "/invoices/create",
        {

          patientId: patient._id,
          tests: testPayloads,
               //visitDate: new Date().toDateString(),
          discount,
          paymentStatus: status,
          paymentMethod,
          bankName,
          paidAmount: Number(paidAmount),
          //referredDoctorId: selectedDoctorId || undefined,  // ✅ ADD THIS LINE
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const invoice = response.data.invoice;
      setGeneratedInvoice(invoice);

      toast({
        title: "Invoice Registered",
        description: `Invoice #: ${invoice.invoiceNumber}`,
      });

      setShowInvoice(true);
    } catch (error: any) {
        const msg = error?.response?.data?.message || "";

        if (
          msg.includes("E11000 duplicate key error") ||
          msg.includes("already assigned")
        ) {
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

  const onRegisterInvoice = async () => {
    if (!selectedTests.some((t) => t._id)) {
      toast({ title: "Add test please!", variant: "destructive" });
      return;
    }

    await handleSubmitToBackend();
  };

  const handleAddPaymentMethod = async (newMethodData) => {
    await addMethod(newMethodData);
    await fetchMethods(); // ✅ Refresh payment methods list
    setIsPaymentMethodDialogOpen(false); // ✅ Close dialog after adding
  };

  const normalizedPatient = {
    fullName: patient?.fullName || patient?.name || "N/A",
    contactNumber: patient?.contactNumber || patient?.contact || "N/A",
    gender: patient?.gender || "N/A",
    patientId: patient?.patientId || "N/A",
    dateOfBirth: patient?.dateOfBirth || null,
    _id: patient?._id || null,
    age: patient?.dateOfBirth ? calculateAge(patient.dateOfBirth) : "N/A",
  };

  return (
    <div className="space-y-6 px-4 sm:px-6 md:px-8 py-4">

      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Patient Test Summary</h2>
        <Button variant="outline" onClick={onBack}>Back</Button>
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
        <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-4 border p-3 rounded-md">
          <div>
            <Label>Test Type</Label>
            <Select
              value={test.type}
              onValueChange={(val) => handleTestChange(index, "type", val)}
            >
              <SelectTrigger><SelectValue placeholder="Select Type" /></SelectTrigger>
              <SelectContent>
                {testTypes.map((type) => (
                  <SelectItem key={type} value={type}>{type}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1">
                <Label>Test Name</Label>
                <Select
                  value={test.name}
                  onValueChange={(val) => handleTestChange(index, "name", val)}
                  disabled={!test.type}
                >
                  <SelectTrigger><SelectValue placeholder="Select Test" /></SelectTrigger>

                  <SelectContent>
                    {testNames[test.type]?.map((testItem) => (
                      <SelectItem
                        key={testItem._id}
                        value={testItem.testName}
                        disabled={selectedTests.some(t => t.name === testItem.testName && t._id !== testItem._id)}
                      >
                        {testItem.testName}
                      </SelectItem>
                    ))}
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

            <div className="text-sm text-muted-foreground mt-1">
              <span>Price: Rs. {test.price || 0}</span> | <span>Time: {test.timeRequired || "-"}</span>
            </div>
          </div>
        </div>
      ))}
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

                   // ⚡ If NO active methods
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
                   // ✅ If methods available

                    <select
                      className="w-full border px-3 py-2 rounded-md radix-select-content"
                      value={paymentMethod}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPaymentMethod(val);
                        if (val !== "Card/Bank") setBankName("");
                      }}>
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
                  onSuccess={async() => {
                    await fetchMethods(); // ✅ Refetch global methods
                    setIsPaymentMethodDialogOpen(false);

                  }}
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
                  onChange={(e) => setDiscount(Number(e.target.value))}
                />
              </div>

              <div className="space-y-2 radix-select-content">
                <label className="text-sm font-medium radix-select-content">Referral Doctor</label>
                <Input
                  placeholder="Search or type doctor name"
                  value={searchDoctor}
                  onChange={(e) => {
                    setSearchDoctor(e.target.value);
                    setShowSuggestions(true);  // show dropdown when typing
                    setSelectedDoctorId("");  // Clear selection if typing
                  }}
                />

                {/* Suggestion Dropdown */}
                {searchDoctor && filteredDoctors.length > 0 && showSuggestions && selectedDoctorId === "" && (
                  <div className="border p-2 rounded-md bg-white shadow-md max-h-48 overflow-y-auto radix-select-content">
                    {filteredDoctors.map((doctor) => (
                      <div
                        key={doctor._id}
                        className="p-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => {
                          setSelectedDoctorId(doctor._id);
                          setSearchDoctor(doctor.doctorName);
                           setShowSuggestions(false);  // ✅ close dropdown after select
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
                >
                  Register Invoice
                </Button>
              </div>
            </div>
          </div>

          <InvoiceDialog
            open={showInvoice}
            onClose={handleInvoiceClose}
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

// PatientTestSummary.tsx
// This component displays the test assignment and invoice summary for a patient after registration.
// It handles test selection, pricing, payment summary, and final invoice generation.


import React, { useMemo, useState,useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTestOptions } from "@/hooks/useTestOptions";
import InvoiceDialog from "@/components/invoice/InvoiceDialog";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, X } from "lucide-react";

interface PatientTestSummaryProps {
  patient: any;
  onBack: () => void;
  onSuccess?: () => void;
}

const PatientTestSummary: React.FC<PatientTestSummaryProps> = ({
  patient,
  onBack,
  onSuccess,
}) => {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const { showError } = useErrorToast();
  const { testTypes, testNames, testDetailsMap } = useTestOptions();

  const [selectedTests, setSelectedTests] = useState<any[]>([
    { type: "", name: "", price: 0, timeRequired: "" },
  ]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [showInvoice, setShowInvoice] = useState(false);
  const [bankName, setBankName] = useState("");

  const handleTestChange = (index: number, field: string, value: string) => {
    const updated = [...selectedTests];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };

    if (field === "name" && value) {
      const details = testDetailsMap[value];
      updated[index] = {
        ...updated[index],
        price: details?.price || 0,
        timeRequired: details?.timeRequired || "N/A",
        _id: details?._id || null,
      };
    }

    setSelectedTests(updated);
  };

  const handleAddTest = () => {
    setSelectedTests([...selectedTests, { type: "", name: "", price: 0, timeRequired: "" }]);
  };

  const handleRemoveTest = (index: number) => {
    const updated = [...selectedTests];
    updated.splice(index, 1);
    setSelectedTests(updated);
  };

  const totalAmount = useMemo(
    () => selectedTests.reduce((sum, t) => sum + (t.price || 0), 0) - discount,
    [selectedTests, discount]
  );

  const [generatedInvoice, setGeneratedInvoice] = useState(null);
  const handleSubmitToBackend = async () => {
    try {
      const testPayloads = selectedTests
       // .filter((test) => test._id && patient._id && user._id && user.labId)
       .filter((test) => test._id && test.price)
        .map((test) => ({
          //lab: user.labId,
          //patient: patient._id,
          //assignedBy: user._id,
          test: test._id,
          price: test.price,
          //visitDate: new Date().toDateString(),
          //invoiceNumber,
        }));


      const response = await apiClient.post(
            "/invoices/create",
            {
              patientId: patient._id,
              tests: testPayloads,
              visitDate: new Date().toDateString(),
              discount,         // ✅ pass applied discount
              paymentStatus: status,
              paymentMethod,    // ✅ pass selected method
              bankName,

            },
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          const invoice = response.data.invoice;
          setGeneratedInvoice(invoice); // ✅ Used to show invoice dialog or print

          toast({
            title: "Invoice Registered",
            description: `Invoice #: ${invoice.invoiceNumber}`,
          });

          // Optional redirect:
          // navigate(`/invoice/${invoice._id}/print`);

          setShowInvoice(true); // ✅ triggers <InvoiceDialog>
          return invoice;
        } catch (error) {
      showError("Test Registration Failed", error);
      throw error;
    }
  };

  const onRegisterInvoice = async () => {
    if (selectedTests.length === 0 || !selectedTests.some((t) => t._id)) {
      toast({
        title: "Add test please!",
        variant: "destructive",
      });
      return;
    }

    try {
      await handleSubmitToBackend();
      toast({ title: "Invoice Registered Successfully" });
      setShowInvoice(true);
    } catch (error) {
      // already handled
    }
  };

  const handleInvoiceClose = () => {
    setShowInvoice(false);
    onSuccess?.(); // ✅ closes parent (dialog in Patients or Profile)
  };

  // ✅ Normalize patient fields for consistency
  const normalizedPatient = {
    fullName: patient?.fullName || patient?.name || "N/A",
    contactNumber: patient?.contactNumber || patient?.contact || "N/A",
    gender: patient?.gender || "N/A",
    patientId: patient?.patientId || "N/A",
    dateOfBirth: patient?.dateOfBirth || null,
    _id: patient?._id || null,
    age: patient?.dateOfBirth ? calculateAge(patient.dateOfBirth) : "N/A",

  };
  const [status, setStatus] = useState("");

  const [showPaymentMethod, setShowPaymentMethod] = useState(false);


  return (
    <div className="space-y-6 p-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Patient Test Summary</h2>
        <Button variant="outline" onClick={onBack}>Back</Button>
      </div>

      <Card id="invoice-pdf" className="p-4">
        <CardHeader>
          <CardTitle>Patient Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
            <p><strong>Patient ID:</strong> {normalizedPatient.patientId}</p>
            <p><strong>Name:</strong> {normalizedPatient.fullName}</p>
            <p><strong>Age:</strong> {normalizedPatient.dateOfBirth ? calculateAge(normalizedPatient.dateOfBirth) : "N/A"}</p>
            <p><strong>Gender:</strong> {normalizedPatient.gender}</p>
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
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Label>Test Name</Label>
                    <Select
                      value={test.name}
                      onValueChange={(val) => handleTestChange(index, "name", val)}
                      disabled={!test.type}
                    >
                      <SelectTrigger><SelectValue placeholder="Select Test" /></SelectTrigger>
                      <SelectContent>
                        {(testNames[test.type] || [])
                          .filter((name) =>
                            name === selectedTests[index].name ||
                            !selectedTests.some((t, i) => i !== index && t.name === name)
                          )
                          .map((name) => (
                            <SelectItem key={name} value={name}>{name}</SelectItem>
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
        <CardHeader><CardTitle>Billing & Payment</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Column: Status + Method + Bank */}
            <div className="space-y-4">
              {/* Payment Status */}
              <div className="space-y-2">
                <Label className="font-medium">Payment Status</Label>
                <RadioGroup
                  value={status}
                  onValueChange={(val) => {
                    setStatus(val);
                    setShowPaymentMethod(val === "Paid" || val === "Partially Paid");
                  }}
                  className="flex gap-6"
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
              </div>

              {/* Payment Method */}
              {showPaymentMethod && (
                <>
                  <div>
                    <Label className="block mb-1 font-medium">Payment Method</Label>
                    <select
                      className="w-full border px-3 py-2 rounded-md"
                      value={paymentMethod}
                      onChange={(e) => {
                        const value = e.target.value;
                        setPaymentMethod(value);
                        if (value !== "Card/Bank") setBankName("");
                      }}
                    >
                      <option value="">Select method</option>
                      <option value="Cash">Cash</option>
                      <option value="Card/Bank">Card/Bank</option>
                      <option value="EasyPaisa">EasyPaisa</option>
                    </select>
                  </div>

                  {/* Bank Dropdown (Conditional) */}
                  {paymentMethod === "Card/Bank" && (
                    <div>
                      <Label className="block mb-2 font-medium">Bank Name</Label>
                      <select
                        className="w-full border px-3 py-2 rounded-md"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                      >
                        <option value="">Select bank</option>
                        <option value="HBL">HBL</option>
                        <option value="UBL">UBL</option>
                        <option value="MCB">MCB</option>
                        <option value="Meezan">Meezan</option>
                        <option value="Bank Al Habib">Bank Al Habib</option>
                        <option value="Faysal Bank">Faysal Bank</option>
                        <option value="Allied Bank">Allied Bank</option>
                      </select>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Right Column: Discount + Submit */}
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
            invoice={generatedInvoice} // ✅ pass full invoice here
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default PatientTestSummary;

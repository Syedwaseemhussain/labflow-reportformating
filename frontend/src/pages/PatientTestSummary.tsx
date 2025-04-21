// PatientTestSummary.tsx
// This component displays the test assignment and invoice summary for a patient after registration.
// It handles test selection, pricing, payment summary, and final invoice generation.


import React, { useMemo, useState } from "react";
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
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [showInvoice, setShowInvoice] = useState(false);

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

  const handleSubmitToBackend = async () => {
    try {
      const testPayloads = selectedTests
        .filter((test) => test._id && patient._id && user._id && user.labId)
        .map((test) => ({
          lab: user.labId,
          patient: patient._id,
          assignedBy: user._id,
          test: test._id,
          price: test.price,
          visitDate: new Date().toDateString(),
        }));

      await Promise.all(
        testPayloads.map((payload) =>
          apiClient.post("/patient-test", payload, {
            headers: { Authorization: `Bearer ${token}` },
          })
        )
      );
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
  };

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
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <div className="w-1/2">
              <Label>Discount %</Label>
              <Input
                type="number"
                min="0"
                placeholder="Discount"
                value={discount === 0 ? "" : discount}
                onChange={(e) => setDiscount(Number(e.target.value))}
              />
            </div>
            <div className="w-1/2">
              <Label>Payment Method</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger><SelectValue placeholder="Select Payment Method" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Card/Bank">Card/Bank</SelectItem>
                  <SelectItem value="EasyPaisa">EasyPaisa</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <p className="text-dialoglg font-semibold">Total Payable: Rs. {totalAmount}</p>
          <Button onClick={onRegisterInvoice}>Register Invoice</Button>

          <InvoiceDialog
            open={showInvoice}
            onClose={handleInvoiceClose}
            patient={normalizedPatient}
            tests={selectedTests}
            discount={discount}
            totalAmount={totalAmount}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default PatientTestSummary;

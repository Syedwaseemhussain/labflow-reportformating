import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast, useErrorToast } from "@/components/ui/use-toast";
import { FileText, CreditCard, Percent, Receipt, User, FileDown } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useNavigate } from "react-router-dom";

const availableTests = [
  { id: "T1", name: "Blood Glucose", price: 45.0, timeRequired: "1 hour" },
  { id: "T2", name: "Complete Blood Count", price: 95.0, timeRequired: "2 hours" },
  { id: "T3", name: "Liver Function", price: 120.0, timeRequired: "3 hours" },
  { id: "T4", name: "Urinalysis", price: 35.0, timeRequired: "1 hour" },
  { id: "T5", name: "Thyroid Panel", price: 150.0, timeRequired: "4 hours" },
  { id: "T6", name: "Lipid Profile", price: 80.0, timeRequired: "2 hours" },
  { id: "T7", name: "Hemoglobin A1C", price: 65.0, timeRequired: "2 hours" },
];

interface TestOrderFormProps {
  patientId?: string;
  patientName?: string;
  isOpen: boolean;
  onClose: () => void;
}

export function TestOrderForm({ patientId, patientName, isOpen, onClose }: TestOrderFormProps) {
  const [selectedTest, setSelectedTest] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [discount, setDiscount] = useState(0);
  const [step, setStep] = useState(1); // 1: Test Selection, 2: Patient Details, 3: Bill
  const { toast } = useToast();
  const navigate = useNavigate();

  const selectedTestData = availableTests.find((test) => test.id === selectedTest);

  const subtotal = selectedTestData ? selectedTestData.price * quantity : 0;
  const discountAmount = subtotal * (discount / 100);
  const total = subtotal - discountAmount;

  const handleTestSelection = (value: string) => {
    setSelectedTest(value);
  };

  const nextStep = () => {
    if (step === 1 && !selectedTest) {
      toast({
        title: "Test Selection Required",
        description: "Please select a test to continue",
        variant: "destructive",
      });
      return;
    }
    setStep(step + 1);
  };

  const prevStep = () => {
    setStep(step - 1);
  };

  const generateInvoice = () => {
    toast({
      title: "Invoice Generated",
      description: "Your invoice has been generated and is ready for download",
    });
  };

  const completeOrder = () => {
    toast({
      title: "Order Completed",
      description: `Test order for ${patientName || "patient"} has been placed successfully`,
    });
    onClose();
    navigate("/tests");
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="w-full sm:max-w-md md:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>New Test Order</SheetTitle>
          <SheetDescription>
            Place a new test order for {patientName || "patient"} (ID: {patientId || "N/A"})
          </SheetDescription>
        </SheetHeader>

        {step === 1 && (
          <div className="py-6 space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <FileText className="h-5 w-5 text-lab-blue" />
              <h3 className="text-lg font-medium">Test Details</h3>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="test-select">Select Test</Label>
                <Select value={selectedTest} onValueChange={handleTestSelection}>
                  <SelectTrigger id="test-select">
                    <SelectValue placeholder="Select a test" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTests.map((test) => (
                      <SelectItem key={test.id} value={test.id}>
                        {test.name} - ${test.price.toFixed(2)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedTestData && (
                <div className="mt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Price</Label>
                      <Input value={`$${selectedTestData.price.toFixed(2)}`} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Required Time</Label>
                      <Input value={selectedTestData.timeRequired} readOnly />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantity</Label>
                    <Input
                      id="quantity"
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                    />
                  </div>
                </div>
              )}
            </div>

            <Button className="w-full mt-6" onClick={nextStep} disabled={!selectedTest}>
              Continue to Patient Details
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="py-6 space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <User className="h-5 w-5 text-lab-blue" />
              <h3 className="text-lg font-medium">Patient Details</h3>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Patient Name</Label>
                <Input value={patientName || "Patient Name"} readOnly />
              </div>

              <div className="space-y-2">
                <Label>Patient ID</Label>
                <Input value={patientId || "Patient ID"} readOnly />
              </div>

              <div className="space-y-2">
                <Label>Selected Test</Label>
                <Input value={selectedTestData?.name || ""} readOnly />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button variant="outline" onClick={prevStep} className="flex-1">
                Back
              </Button>
              <Button onClick={nextStep} className="flex-1">
                Review & Pay
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="py-6 space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <Receipt className="h-5 w-5 text-lab-blue" />
              <h3 className="text-lg font-medium">Bill Summary</h3>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Order Summary</CardTitle>
                <CardDescription>Test order details and payment</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span>Test:</span>
                  <span>{selectedTestData?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>Quantity:</span>
                  <span>{quantity}</span>
                </div>
                <div className="flex justify-between">
                  <span>Price per test:</span>
                  <span>${selectedTestData?.price.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Subtotal:</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>

                <div className="pt-2 space-y-2">
                  <div className="flex items-center gap-2">
                    <Percent className="h-4 w-4" />
                    <Label htmlFor="discount">Discount (%)</Label>
                  </div>
                  <Input
                    id="discount"
                    type="number"
                    min={0}
                    max={100}
                    value={discount}
                    onChange={(e) => setDiscount(Math.min(100, parseInt(e.target.value) || 0))}
                  />
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount:</span>
                    <span>-${discountAmount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between text-lg font-bold border-t pt-2">
                  <span>Total:</span>
                  <span>${total.toFixed(2)}</span>
                </div>

                <div className="pt-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    <Label>Payment Method</Label>
                  </div>
                  <Select defaultValue="cash">
                    <SelectTrigger>
                      <SelectValue placeholder="Select payment method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      <SelectItem value="card">Credit/Debit Card</SelectItem>
                      <SelectItem value="insurance">Insurance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
              <CardFooter className="flex-col gap-3">
                <Button className="w-full" onClick={completeOrder}>
                  Complete Order
                </Button>
                <Button
                  variant="outline"
                  className="w-full flex items-center gap-2"
                  onClick={generateInvoice}
                >
                  <FileDown className="h-4 w-4" />
                  Generate Invoice
                </Button>
              </CardFooter>
            </Card>

            <Button variant="outline" onClick={prevStep} className="w-full">
              Back
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

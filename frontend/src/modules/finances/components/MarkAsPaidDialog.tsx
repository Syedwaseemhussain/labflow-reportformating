import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { usePaymentMethods } from "@finances/hooks/usePaymentMethods";
import { useBankCards } from "@finances/hooks/useBankCards";


interface MarkAsPaidDialogProps {
  invoiceId: string;
  onSuccess?: () => void;
  onClose: () => void;
  open: boolean;
}

const MarkAsPaidDialog: React.FC<MarkAsPaidDialogProps> = ({
  invoiceId,
  onSuccess,
  onClose,
  open,
}) => {
  const { toast } = useToast();
  const [invoice, setInvoice] = useState<any>(null);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [bankName, setBankName] = useState("");
  const { methods } = usePaymentMethods();
  const { cards } = useBankCards();


  const fetchInvoice = async () => {
    try {
      const res = await apiClient.get(`/invoices/${invoiceId}`);
      setInvoice(res.data);
    } catch (err) {
      toast({ title: "Invoice not found", variant: "destructive" });
    }
  };

  useEffect(() => {
    if (invoiceId && open) {
      fetchInvoice();
    }
  }, [invoiceId, open]);

  const handleMarkAsPaid = async () => {
    if (!paidAmount || paidAmount <= 0) {
      toast({ title: "Enter valid paid amount", variant: "destructive" });
      return;
    }
    if (!paymentMethod) {
      toast({ title: "Select payment method", variant: "destructive" });
      return;
    }

    try {
         const res = await apiClient.patch("/invoices/mark-paid", {
        invoiceId,
        paidAmount,
        paymentMethod,
        bankName,
      });

        // ✅ Validate backend response
            if (!res?.data || !res.data._id || !["Paid", "Partially Paid"].includes(res.data.paymentStatus)) {
              throw new Error("Invalid payment response from server");
            }

        // ✅ Success only if paymentStatus is valid
      toast({
            title: "✅ Payment Successful",
            description: `Rs. ${paidAmount} received.`,
          });
      await fetchInvoice(); // 🔁 Refresh invoice details after update
      // ✅ Reset local input fields
      setPaidAmount(0);         // ✅ Clear amount
      setPaymentMethod("");     // ✅ Clear method
      setBankName("");          // ✅ Clear bank
      // ✅ Notify parent to re-fetch list (Finance.tsx)
          onSuccess?.();
      } catch (err: any) {
      toast({
        title: err?.response?.data?.message || "Payment failed",
        variant: "destructive",
      });
    }
  };

  const due = Math.max((invoice?.totalAmount || 0) - (invoice?.paidAmount || 0), 0);



  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mark as Paid</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-sm">
          <div className="bg-muted p-3 rounded-md space-y-1">
            <p><strong>Invoice #:</strong> {invoice?.invoiceNumber}</p>
            <p><strong>Patient:</strong> {invoice?.patientId?.fullName}</p>
            <p><strong>Status:</strong> {invoice?.paymentStatus}</p>
            <p>
              <strong>Total:</strong> Rs. {invoice?.totalAmount} <br />
              <strong>Paid:</strong> Rs. {invoice?.paidAmount || 0} <br />
              <strong>Due:</strong> Rs. {due}
            </p>
          </div>

          <div>
            <Label>Amount Received</Label>
            <Input
              type="number"
              value={paidAmount === 0 ? "" : paidAmount}
              onChange={(e) => setPaidAmount(Number(e.target.value))}
              placeholder="Enter amount"
              min={1}
            />
          </div>

          <div>
            <Label className="block mb-1">Payment Method</Label>
            <select
              className="w-full border px-3 py-2 rounded-md"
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
          </div>

          {paymentMethod === "Bank Cards" && (
                          <div>
                            <Label className="block mb-2 font-medium">Bank Name</Label>
                            {cards.length === 0 ? (
                              <p className="text-sm text-muted-foreground">Loading bank cards...</p>
                            ) : (
                              <select
                                className="w-full border px-3 py-2 rounded-md"
                                value={bankName}
                                onChange={(e) => setBankName(e.target.value)}
                              >
                                <option value="">Select bank</option>
                                {cards.filter((c) => c.isActive).map((card) => (
                                  <option key={card._id} value={card.bankName}>
                                    {card.bankName}
                                  </option>
                                ))}
                              </select>

                            )}
                          </div>
                        )}
        </div>

        <DialogFooter className="mt-4">
          <Button onClick={handleMarkAsPaid}>Confirm Payment</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default MarkAsPaidDialog;

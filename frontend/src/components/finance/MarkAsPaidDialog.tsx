import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { apiClient } from "@/lib/api";

export const MarkAsPaidDialog = ({
  invoiceId,
  onSuccess,
}: {
  invoiceId: string;
  onSuccess: () => void;
}) => {
  const [open, setOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [bankName, setBankName] = useState("");

  const handleSubmit = async () => {
    await apiClient.patch(`/invoices/mark-paid`, {
      invoiceId,
      paymentMethod,
      bankName,
    });
    setOpen(false);
    onSuccess();
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="text-xs"
      >
        Mark as Paid
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Invoice as Paid</DialogTitle>
          </DialogHeader>

          <Select onValueChange={setPaymentMethod}>
            <SelectTrigger>
              <SelectValue placeholder="Select Payment Method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Cash">Cash</SelectItem>
              <SelectItem value="Card/Bank">Card/Bank</SelectItem>
              <SelectItem value="EasyPaisa">EasyPaisa</SelectItem>
            </SelectContent>
          </Select>

          {paymentMethod === "Card/Bank" && (
            <Input
              placeholder="Bank Name"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="mt-2"
            />
          )}

          <Button onClick={handleSubmit} className="w-full mt-4">
            Confirm Payment
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
};

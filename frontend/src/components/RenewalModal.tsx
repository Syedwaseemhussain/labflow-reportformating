import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast";

interface RenewalModalProps {
  open: boolean;              // <-- Yeh line important hai!
  onClose: () => void;
  lab: any;
  user: any;
}

export function RenewalModal({ open, onClose, lab, user }: RenewalModalProps) {
  const [plan, setPlan] = useState(lab?.plan || "Basic");
  const [receipt, setReceipt] = useState<File | null>(null);
  const [reference, setReference] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // EasyPaisa/JazzCash numbers (customize)
  const jazzcash = "03345071087";
  const easypaisa = "03345071087";

  const planPrices = {
    Trial: 0,
    Basic: 2000,
    Standard: 4000,
    Premium: 8000,
  };

  

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      // Backend pe request bhejo (save for manual approval)
      // API: /lab/renewal-request (POST)
      // body: { plan, receipt, reference }
      // TODO: Upload logic (FormData with receipt file)
      toast({
        title: "Renewal request sent!",
        description:
          "Hamari team 30 mins me verify kr k expiry extend kr degi. WhatsApp: 03xx-xxxxxxx",
      });
      onClose();
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Failed",
        description: "Could not submit renewal request. Try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Renew Lab Subscription</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <label className="block font-semibold">Select Plan:</label>
          <select
            value={plan}
            onChange={e => setPlan(e.target.value)}
            className="w-full border rounded px-3 py-2"
          >
            <option value="Basic">Basic (Rs. 2500/mo)</option>
            {/* <option value="Standard">Standard (Rs. 4000/mo)</option>
            <option value="Premium">Premium (Rs. 8000/mo)</option> */}
          </select>

          <div className="bg-blue-50 rounded p-3">
            <div className="font-medium mb-1">Pay via EasyPaisa/JazzCash:</div>
            <div>JazzCash: <b>{jazzcash}</b></div>
            <div>EasyPaisa: <b>{easypaisa}</b></div>
            <div className="text-xs text-gray-500 mt-1">
              {/* Amount: <b>Rs. {planPrices[plan]}</b> (apne number se send kro, reference save kro) */}
            </div>
          </div>

          <label className="block font-semibold">Transaction Reference/ID:</label>
          <Input
            placeholder="Enter Transaction ID or Reference"
            value={reference}
            onChange={e => setReference(e.target.value)}
            required
          />

          <label className="block font-semibold">Upload Receipt (optional):</label>
          <Input
            type="file"
            accept="image/*"
            onChange={e => setReceipt(e.target.files?.[0] || null)}
          />

          <Button
            className="w-full bg-[#008080]"
            disabled={submitting || !reference}
            onClick={handleSubmit}
          >
            {submitting ? "Submitting..." : "Submit Renewal Request"}
          </Button>

          <div className="text-xs text-gray-500 mt-2">
            Hamari team aapko call ya WhatsApp pe update kr degi after verification.
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

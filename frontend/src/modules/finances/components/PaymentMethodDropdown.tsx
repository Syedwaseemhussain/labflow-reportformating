import { useEffect, useState } from "react";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { apiClient } from "@/lib/api"; // ✅ Your centralized axios client

interface PaymentMethod {
  _id: string;
  methodName: string;
}

interface PaymentMethodDropdownProps {
  value: string;
  onChange: (value: string) => void;
}

export function PaymentMethodDropdown({ value, onChange }: PaymentMethodDropdownProps) {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchPaymentMethods = async () => {
      try {
        const res = await apiClient.get("/finance/payment-methods"); // ✅ Adjust your API endpoint
        setPaymentMethods(res.data || []);
      } catch (error) {
        console.error("🚨 Failed to load payment methods", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentMethods();
  }, []);

  if (loading) {
    return <p>Loading Payment Methods...</p>;
  }

  if (paymentMethods.length === 0) {
    return (
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">No payment methods found.</p>
        <Button variant="outline" onClick={() => navigate("/finance?tab=payment-methods")}>
          ➕ Add Payment Method
        </Button>
      </div>
    );
  }

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select Payment Method" />
      </SelectTrigger>
      <SelectContent>
        {paymentMethods.map((method) => (
          <SelectItem key={method._id} value={method.methodName}>
            {method.methodName}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

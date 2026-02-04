import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/use-toast";
import { CreditCard, Plus } from "lucide-react";
import { usePaymentMethods } from "@finances/hooks/usePaymentMethods";
import { useState } from "react";
import { AddPaymentMethodDialog } from "./AddPaymentMethodDialog"; // ✅ Import the new dialog
import { IfHasPermission } from "@/components/secure/IfHasPermission";

// ✅ NEW: Props Added
interface PaymentMethodsViewProps {
  mode?: "full" | "dialog-only";
  onSuccess?: () => void;
}

export default function PaymentMethodsView({ mode = "full", onSuccess }: PaymentMethodsViewProps) {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const { methods, addMethod, toggleMethod, loading, fetchMethods } = usePaymentMethods();

  // ✅ Extract existing method names for the dialog
  const existingMethodNames = methods.map(method => method.name);

  // ✅ Handle success from dialog
  const handleDialogSuccess = async () => {
    await fetchMethods(); // Refresh the list
    if (onSuccess) {
      await onSuccess();
    }
    toast({
      title: "Payment Method Added",
      description: "New payment method has been added successfully."
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-xl font-bold">Payment Methods</CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Set up payment methods to receive payments.
          </p>
        </div>

        {/* ✅ Updated Add Button */}
        <IfHasPermission permission="add_payments_methods">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDialogOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Method
          </Button>
        </IfHasPermission>
      </CardHeader>

      {/* ✅ NEW: Add Payment Method Dialog */}
      <AddPaymentMethodDialog
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSuccess={handleDialogSuccess}
        existingMethods={existingMethodNames}
      />

      {/* ✅ Conditional Table Rendering */}
      {mode === "full" && (
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <p className="text-muted-foreground">Loading payment methods...</p>
            </div>
          ) : methods.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CreditCard className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No payment methods</h3>
              <p className="text-muted-foreground mb-4">
                Add your first payment method to get started.
              </p>
              <Button onClick={() => setDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Payment Method
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Method Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <IfHasPermission permission="toggle_payments_methods">
                    <TableHead className="text-right">Actions</TableHead>
                  </IfHasPermission>
                </TableRow>
              </TableHeader>
              <TableBody>
                {methods.map((method) => (
                  <TableRow key={method._id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4" />
                        {method.name}
                      </div>
                    </TableCell>
                    <TableCell>{method.description || "—"}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${method.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                        }`}>
                        {method.isActive ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <IfHasPermission permission="toggle_payments_methods">
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleMethod(method._id)}
                          className={method.isActive ? "text-red-600" : "text-green-600"}
                        >
                          {method.isActive ? "Disable" : "Enable"}
                        </Button>
                      </TableCell>
                    </IfHasPermission>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      )}
    </Card>
  );
}
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { CreditCard, Plus } from "lucide-react";
import { usePaymentMethods } from "@finances/hooks/usePaymentMethods";
import { useState } from "react";

// ✅ NEW: Props Added
interface PaymentMethodsViewProps {
  mode?: "full" | "dialog-only";
  onSuccess?: () => void;
}

export default function PaymentMethodsView({ mode = "full", onSuccess }: PaymentMethodsViewProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const { methods, addMethod, toggleMethod, loading, fetchMethods } = usePaymentMethods();


  const handleSubmit = async (formData: FormData) => {
    const name = formData.get("name") as string;
    const description = formData.get("description") as string;
    await addMethod({ name, description });
    toast({ title: "Payment Method Added", description: `${name} has been added.` });
    await fetchMethods();
    if (onSuccess) {
        await onSuccess(); // ✅ Then external onSuccess call karo safe
      }
  };

  return (
    <Card>
      <CardHeader className="flex items-center justify-between pb-2">
        <CardTitle className="text-xl font-bold">Payment Methods</CardTitle>
                      <p>Set up payment methods to receive payments.</p>


        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="ml-auto">
              <Plus className="h-4 w-4 mr-2" />
              Add Method
            </Button>
          </DialogTrigger>

          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Payment Method</DialogTitle>
              <DialogDescription>Add a new payment method to the system.</DialogDescription>
            </DialogHeader>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);

                // ✅ Step 1: Add new method
                await handleSubmit(formData);

                // ✅ Step 2: Refresh the payment methods
                await fetchMethods();

                // ✅ Step 3: Reset the form
                (e.target as HTMLFormElement).reset();

                // ✅ Step 4: Close the Dialog
                setOpen(false);
              }}
            >

              <div className="space-y-4 py-4">
                <Label htmlFor="name">Method Name</Label>
                <Input name="name" required placeholder="Cash/Bank/Easy Paisa, Jazz Cash"/>
                <Label htmlFor="description">Description (Optional)</Label>
                <Input name="description" placeholder="Add any Description"/>
              </div>
              <DialogFooter>
                <Button type="submit">Add Method</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>

      {/* ✅ Conditional Table Rendering */}
      {mode === "full" && (
        <CardContent>
          {loading ? (
            <p>Loading...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Method Name</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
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
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        method.isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                      }`}>
                        {method.isActive ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => toggleMethod(method._id)}>
                        {method.isActive ? "Disable" : "Enable"}
                      </Button>
                    </TableCell>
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

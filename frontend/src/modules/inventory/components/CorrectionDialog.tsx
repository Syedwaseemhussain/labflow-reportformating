import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { format } from "date-fns";

type CorrectionType =
  | "correction"
  | "adjustment"
  | "rejection"
  | "damage"
  | "missing"
  | "partial_rejection";

type IssuedRecord = {
  id: string;
  itemName?: string;
  batchNumber?: string;
  quantity: number;
  unit: string;
  issuedTo?: string;
  issuedDate?: string | Date;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: { quantity: number; remarks: string; type: CorrectionType; unit: string }) => void;
  issuedRecord: IssuedRecord | null | undefined;
};

export function CorrectionDialog({ open, onClose, onSubmit, issuedRecord }: Props) {
  if (!issuedRecord) return null;

  const schema = z.object({
    type: z.enum([
      "correction",
      "adjustment",
      "rejection",
      "damage",
      "missing",
      "partial_rejection",
    ]),
    quantity: z.coerce
      .number()
      .min(1, "Enter correction quantity")
      .max(issuedRecord.quantity, `Cannot exceed issued quantity (${issuedRecord.quantity})`),
    remarks: z.string().min(1, "Remarks are required"),
    // not required by backend; shown only for UX
    date: z.coerce.date().optional(),
    // required by your DTO; we feed it from the issued record
    unit: z.string().min(1),
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: "correction",
      quantity: 1,
      remarks: "",
      date: new Date(),
      unit: issuedRecord.unit,
    },
  });

  // Re-sync when the record changes
  useEffect(() => {
    form.reset({
      type: "correction",
      quantity: 1,
      remarks: "",
      date: new Date(),
      unit: issuedRecord.unit,
    });
  }, [issuedRecord, form]);

  const issuedDate =
    issuedRecord.issuedDate ? format(new Date(issuedRecord.issuedDate), "dd-MMM-yyyy") : "—";

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="p-2 sm:p-6 rounded-lg max-w-full w-full sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg">
            Correct Issued Stock{" "}
            <span className="block text-xs text-blue-600">
              {issuedRecord.itemName} ({issuedRecord.batchNumber})
            </span>
          </DialogTitle>
        </DialogHeader>

        {/* Issued info */}
        <div className="text-sm mb-2">
          <strong>Issued Quantity:</strong> {issuedRecord.quantity} {issuedRecord.entryMode}
          <br />
          <strong>Issued To:</strong> {issuedRecord.issuedTo || "—"}
          <br />
          <strong>Date:</strong> {issuedDate}
        </div>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              onSubmit({
                quantity: data.quantity,
                remarks: data.remarks,
                type: data.type,
                unit: issuedRecord.unit, // ensure we send server-expected unit
              });
              onClose();
            })}
            className="flex flex-col gap-3"
            autoComplete="off"
          >
            {/* Type */}
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correction Type</FormLabel>
                  <FormControl>
                    <select {...field} className="w-full border rounded px-3 py-2 bg-background">
                      <option value="correction">Correction</option>
                      <option value="adjustment">Adjustment</option>
                      <option value="rejection">Rejection</option>
                      <option value="damage">Damage</option>
                      <option value="missing">Missing</option>
                      <option value="partial_rejection">Partial Rejection</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Quantity */}
            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correction Quantity *</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={issuedRecord.quantity}
                      value={field.value}
                      onChange={(e) =>
                        field.onChange(e.target.value === "" ? "" : Number(e.target.value))
                      }
                      className="w-full"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Remarks */}
            <FormField
              control={form.control}
              name="remarks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Remarks *</FormLabel>
                  <FormControl>
                    <Input placeholder="Reason for correction" {...field} className="w-full" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Date (optional, for UX only) */}
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correction Date</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      value={field.value ? format(field.value, "yyyy-MM-dd") : ""}
                      onChange={(e) => field.onChange(new Date(e.target.value))}
                      className="w-full"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Hidden unit to satisfy DTO */}
            <input type="hidden" {...form.register("unit")}  />

            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" className="flex-1">
                Save Correction
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

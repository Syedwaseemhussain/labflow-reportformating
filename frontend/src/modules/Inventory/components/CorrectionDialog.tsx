import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { format } from "date-fns";


export function CorrectionDialog({
  open,
  onClose,
  onSubmit,
  issuedRecord, // the original issued stock record
}) {
    if (!issuedRecord) return null;


  const correctionSchema = z.object({
    type: z.enum(["Correction", "Reversal"]),
    quantity: z.coerce.number()
      .min(1, "Enter correction quantity")
      .max(issuedRecord?.quantity ?? 1, `Cannot exceed issued quantity (${issuedRecord?.quantity ?? 1})`),
    remarks: z.string().min(1, "Remarks are required"),
    date: z.coerce.date(),
  });


  const form = useForm({
    resolver: zodResolver(correctionSchema),
    defaultValues: {
      type: "Correction",
      quantity: 1,
      remarks: "",
      date: new Date(),
    },
  });

  if (!issuedRecord) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="p-2 sm:p-6 rounded-lg max-w-full w-full sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg">
            Correct Issued Stock <span className="block text-xs text-blue-600">{issuedRecord.itemName} ({issuedRecord.batchNumber})</span>
          </DialogTitle>
        </DialogHeader>
        {/* Show issued record info (readonly) */}
        <div className="text-sm mb-2">
          <strong>Issued Quantity:</strong> {issuedRecord.quantity} {issuedRecord.unit}<br/>
          <strong>Issued To:</strong> {issuedRecord.issuedTo}<br/>
          <strong>Date:</strong> {format(new Date(issuedRecord.issuedDate), "dd-MMM-yyyy")}
        </div>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              onSubmit({
                quantity: data.quantity,
                remarks: data.remarks,
                type: data.type,
                // DO NOT send date, issuedRecordId
              });

              onClose();
            })}
            className="flex flex-col gap-3"
            autoComplete="off"
          >
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correction Type</FormLabel>
                  <FormControl>
                    <select {...field} className="input w-full">
                      <option value="Correction">Correction</option>
                      <option value="Reversal">Reversal</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
                      {...field}
                      value={field.value}
                      onChange={e => field.onChange(e.target.value === "" ? "" : Number(e.target.value))}
                      className="w-full"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correction Date *</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      value={format(field.value, "yyyy-MM-dd")}
                      onChange={e => field.onChange(new Date(e.target.value))}
                      className="w-full"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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

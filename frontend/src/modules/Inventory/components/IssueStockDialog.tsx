import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext"

const issueSchema = z.object({
  quantity: z.number().min(1, "Must be at least 1"),
  issuedTo: z.string().min(1, "Enter destination"),
  issuedBy: z.string().min(1, "Required"),
  issueDate: z.date(),
  remarks: z.string().optional(),
  entryMode: z.enum(["total", "boxes"]).optional(),
  numberOfBoxes: z.number().optional(),
  unitsPerBox: z.number().optional(),
});

export function IssueStockDialog({
  open,
  onClose,
  onSubmit,
  batch,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  batch: {
    id: string;
    itemId: string;
    batchNumber: string;
    name?: string;
    quantity?: number;
    size?: string;
    expiryDate?: string;
    unit?: string;
    numberOfBoxes?: number;
    unitsPerBox?: number;
  } | null;
}) {
  const { user: currentUser } = useAuth();

  // These will use batch values if provided, else fallback to defaults
  const [entryMode, setEntryMode] = useState<"total" | "boxes">("total");
  const [numberOfBoxes, setNumberOfBoxes] = useState<number>(batch?.numberOfBoxes || 1);
  const [unitsPerBox, setUnitsPerBox] = useState<number>(batch?.unitsPerBox || (batch?.quantity || 1));

  const form = useForm({
    resolver: zodResolver(issueSchema),
    defaultValues: {
      quantity: 1,
      issuedTo: "",
      issuedBy: currentUser?._id || "",
      issueDate: new Date(),
      remarks: "",
    },
  });

  // On open, reset form and default values from batch
  useEffect(() => {
    if (open && batch) {
      setEntryMode("total");
      setNumberOfBoxes(batch.numberOfBoxes || 1);
      setUnitsPerBox(batch.unitsPerBox || (batch.quantity || 1));
      form.reset({
        quantity: 1,
        issuedTo: "",
        issuedBy: currentUser?._id || "",
        issueDate: new Date(),
        remarks: "",
      });
    }
    // eslint-disable-next-line
  }, [open, batch, currentUser?._id]);

  if (!batch) return null;

  // Robust total-to-issue logic
  const totalToIssue =
    entryMode === "boxes"
      ? Math.min(numberOfBoxes * unitsPerBox, batch.quantity || 0)
      : form.watch("quantity");

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="p-2 sm:p-6 rounded-lg max-w-full w-full sm:max-w-md" style={{ maxHeight: "98vh", overflowY: "auto" }}>
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg">
            Issue Stock — <span className="block text-xs text-blue-600">{batch.name || batch.batchNumber}</span>
          </DialogTitle>
        </DialogHeader>

        {/* Batch info badges */}
        <div className="flex flex-wrap gap-2 mb-3">
          <Badge className="text-xs">{batch.batchNumber}</Badge>
          {batch.size && <Badge className="text-xs" variant="outline">{batch.size}</Badge>}
          <Badge className="text-xs" variant="outline">{batch.quantity} {batch.unit}</Badge>
          {batch.expiryDate && (
            <Badge className="text-xs" variant="outline">
              Exp: {format(new Date(batch.expiryDate), "dd-MMM-yyyy")}
            </Badge>
          )}
        </div>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              onSubmit({
                ...data,
                itemId: batch.itemId,
                batchId: batch.id,
                size: batch.size || "N/A",
                expiryDate: batch.expiryDate,
                unit: batch.unit || "",
                issuedBy: currentUser?._id,
                quantity: totalToIssue,
                entryMode,
                numberOfBoxes: entryMode === "boxes" ? numberOfBoxes : undefined,
                unitsPerBox: entryMode === "boxes" ? unitsPerBox : undefined,
              });
              onClose();
            })}
            className="flex flex-col gap-3"
            autoComplete="off"
          >
            {/* Entry Mode Switch */}
            <div>
              <FormLabel className="block mb-1">How would you like to enter quantity?</FormLabel>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  className={`flex-1 font-semibold transition
                    ${entryMode === "total"
                      ? "bg-primary text-white"
                      : "bg-muted text-primary border border-primary/30"}
                  `}
                  onClick={() => setEntryMode("total")}
                >
                  Total Units
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className={`flex-1 font-semibold transition
                    ${entryMode === "boxes"
                      ? "bg-primary text-white"
                      : "bg-muted text-primary border border-primary/30"}
                  `}
                  onClick={() => setEntryMode("boxes")}
                >
                  By Boxes
                </Button>
              </div>
            </div>
            {/* Dynamic Quantity Fields */}
            {entryMode === "total" ? (
              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity to Issue *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        max={batch.quantity}
                        {...field}
                        onChange={e =>
                          field.onChange(Math.min(Number(e.target.value), batch.quantity))
                        }
                        className="text-base w-full"
                      />
                    </FormControl>
                    <FormMessage />
                    <div className="text-xs text-muted-foreground">
                      Max available: {batch.quantity} {batch.unit}
                    </div>
                  </FormItem>
                )}
              />
            ) : (
              <>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1">
                    <FormLabel>Number of Boxes *</FormLabel>
                    <Input
                      type="number"
                      min={1}
                      value={numberOfBoxes}
                      onChange={e =>
                        setNumberOfBoxes(
                          Math.max(1, Math.min(Number(e.target.value), batch.numberOfBoxes || batch.quantity || 1))
                        )
                      }
                      className="w-full"
                    />
                  </div>
                  <div className="flex-1">
                    <FormLabel>Units per Box *</FormLabel>
                    <Input
                      type="number"
                      min={1}
                      value={unitsPerBox}
                      onChange={e =>
                        setUnitsPerBox(
                          Math.max(1, Math.min(Number(e.target.value), batch.unitsPerBox || batch.quantity || 1))
                        )
                      }
                      className="w-full"
                    />
                  </div>
                </div>
                <div className="text-xs text-muted-foreground">
                  Total to issue:{" "}
                  <span className="text-blue-700 font-bold">
                    {Math.min(numberOfBoxes * unitsPerBox, batch.quantity)}
                  </span>{" "}
                  {batch.unit}
                  {numberOfBoxes * unitsPerBox > batch.quantity && (
                    <span className="ml-2 text-red-500">Max stock is {batch.quantity}</span>
                  )}
                </div>
              </>
            )}
            {/* Issued To */}
            <FormField
              control={form.control}
              name="issuedTo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Issued To *</FormLabel>
                  <FormControl>
                    <Input placeholder="Lab/Department/Person" {...field} className="text-base w-full" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {/* Issued By (readonly, user ID) */}
            <FormField
              control={form.control}
              name="issuedBy"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Issued By *</FormLabel>
                  <FormControl>
                    <>
                      <Input readOnly value={currentUser?.name} tabIndex={-1} className="text-base w-full bg-muted" />
                      <input type="hidden" {...field} value={currentUser?._id} />
                    </>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {/* Issue Date */}
            <FormField
              control={form.control}
              name="issueDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date *</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      value={format(field.value, "yyyy-MM-dd")}
                      onChange={(e) => field.onChange(new Date(e.target.value))}
                      className="text-base w-full"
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
                  <FormLabel>Remarks (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Purpose / Note" {...field} className="text-base w-full" />
                  </FormControl>
                </FormItem>
              )}
            />
            {/* Sticky Actions */}
            <div className="flex gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" className="flex-1">
                Issue Stock
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

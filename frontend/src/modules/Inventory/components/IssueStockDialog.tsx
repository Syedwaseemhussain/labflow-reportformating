import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Form, FormField, FormItem, FormLabel, FormControl, FormMessage,
} from "@/components/ui/form";
import { useAuth } from "@/contexts/AuthContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchLabUsers } from "../api/stockIssue";

type EntryMode = "total" | "boxes" | "bottles" | "kits";

type IssueFormValues = z.infer<typeof issueSchema>;

const issueSchema = z.object({
  issuedTo: z.string().min(1, "Enter destination"),
  issuedBy: z.string().min(1, "Required"),
  issueDate: z.date(),
  remarks: z.string().optional(),
  entryMode: z.enum(["total", "boxes", "bottles", "kits"]),
  // common
  quantity: z.number().min(1, "Must be at least 1"),
  // boxes
  numberOfBoxes: z.number().optional(),
  unitsPerBox: z.number().optional(),
  // bottles
  numberOfBottles: z.number().optional(),
  volumePerBottle: z.number().optional(),
  // kits
  numberOfKits: z.number().optional(),
  testsPerKit: z.number().optional(),
}).superRefine((data, ctx) => {
  if (data.entryMode === "boxes") {
    if (!data.numberOfBoxes || data.numberOfBoxes < 1) {
      ctx.addIssue({ code: "custom", path: ["numberOfBoxes"], message: "Number of boxes must be at least 1" });
    }
    if (!data.unitsPerBox || data.unitsPerBox < 1) {
      ctx.addIssue({ code: "custom", path: ["unitsPerBox"], message: "Units per box must be at least 1" });
    }
  }
  if (data.entryMode === "bottles") {
    if (!data.numberOfBottles || data.numberOfBottles < 1) {
      ctx.addIssue({ code: "custom", path: ["numberOfBottles"], message: "Number of bottles must be at least 1" });
    }
    if (!data.volumePerBottle || data.volumePerBottle <= 0) {
      ctx.addIssue({ code: "custom", path: ["volumePerBottle"], message: "Volume per bottle must be > 0" });
    }
  }
  if (data.entryMode === "kits") {
    if (!data.numberOfKits || data.numberOfKits < 1) {
      ctx.addIssue({ code: "custom", path: ["numberOfKits"], message: "Number of kits must be at least 1" });
    }
    if (!data.testsPerKit || data.testsPerKit < 1) {
      ctx.addIssue({ code: "custom", path: ["testsPerKit"], message: "Tests per kit must be at least 1" });
    }
  }
});

export interface IssueStockDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: any) => void; // will send exactly what backend expects
  batch: {
    id: string;
    itemId: string;
    batchNumber: string;
    name?: string;
    unit?: string;
    expiryDate?: string;
    // BASE units or containers left depending on entryMode:
    quantity?: number;

    entryMode?: EntryMode;

    // when entryMode='boxes'
    numberOfBoxes?: number;
    unitsPerBox?: number;

    // when entryMode='bottles'
    numberOfBottles?: number;
    volumePerBottle?: number;

    // when entryMode='kits'
    numberOfKits?: number;
    testsPerKit?: number;
  } | null;
}

export function IssueStockDialog({ open, onClose, onSubmit, batch }: IssueStockDialogProps) {
  const { user: currentUser } = useAuth();
  const [entryMode, setEntryMode] = useState<EntryMode>(batch?.entryMode || "total");
  const [labUsers, setLabUsers] = useState<Array<{ _id: string, name: string, role: string }>>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);


  const form = useForm<IssueFormValues>({
    resolver: zodResolver(issueSchema),
    defaultValues: {
      issuedTo: "",
      issuedBy: currentUser?._id || "",
      issueDate: new Date(),
      remarks: "",
      entryMode: batch?.entryMode || "total",
      quantity: 1,
      numberOfBoxes: batch?.numberOfBoxes || 1,
      unitsPerBox: batch?.unitsPerBox || 1,
      numberOfBottles: batch?.numberOfBottles || 1,
      volumePerBottle: batch?.volumePerBottle || 0,
      numberOfKits: batch?.numberOfKits || 1,
      testsPerKit: batch?.testsPerKit || 1,
    },
  });

  // Reset on batch change
  useEffect(() => {
    if (open && batch) {
      form.reset({
        issuedTo: "",
        issuedBy: currentUser?._id || "",
        issueDate: new Date(),
        remarks: "",
        entryMode: batch.entryMode || "total",
        quantity: 1,
        numberOfBoxes: Math.max(1, batch.numberOfBoxes || 0),
        unitsPerBox: Math.max(1, batch.unitsPerBox || 0),
        numberOfBottles: Math.max(1, batch.numberOfBottles || 0),
        volumePerBottle: Math.max(0, batch.volumePerBottle || 0),
        numberOfKits: Math.max(1, batch.numberOfKits || 0),
        testsPerKit: Math.max(1, batch.testsPerKit || 0),
      });
      setEntryMode(batch.entryMode || "total");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, batch]);

  // Fetch lab users
  useEffect(() => {
    if (open) {
      setLoadingUsers(true);
      // Ye API call aapko banani hogi
      fetchLabUsers()
        .then(users => setLabUsers(users))
        .finally(() => setLoadingUsers(false));
    }
  }, [open]);

  const maxContainers = useMemo(() => {
    if (!batch) return 0;
    switch (entryMode) {
      case "boxes": return batch.numberOfBoxes ?? 0;
      case "bottles": return batch.numberOfBottles ?? 0;
      case "kits": return batch.numberOfKits ?? 0;
      default: return batch.quantity ?? 0; // total mode uses batch.quantity directly
    }
  }, [batch, entryMode]);

  const getContainerQty = (): number => {
    const v = form.getValues();
    switch (entryMode) {
      case "boxes": return Math.min(v.numberOfBoxes || 0, maxContainers);
      case "bottles": return Math.min(v.numberOfBottles || 0, maxContainers);
      case "kits": return Math.min(v.numberOfKits || 0, maxContainers);
      default: return Math.min(v.quantity || 0, maxContainers);
    }
  };

  const getSizePerUnit = (): number => {
    const v = form.getValues();
    switch (entryMode) {
      case "boxes": return v.unitsPerBox || 0;
      case "bottles": return v.volumePerBottle || 0;
      case "kits": return v.testsPerKit || 0;
      default: return 1;
    }
  };

  const totalUnits = getContainerQty() * getSizePerUnit();

  if (!batch) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="p-2 sm:p-6 rounded-lg max-w-full w-full sm:max-w-md" style={{ maxHeight: "98vh", overflowY: "auto" }}>
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg">
            Issue Stock —{" "}
            <span className="block text-xs text-blue-600">
              Batch No # {batch.name || batch.batchNumber}
            </span>
          </DialogTitle>
        </DialogHeader>

        {/* Badges / batch info */}
        <div className="flex flex-wrap gap-2 mb-3">
          {batch.entryMode === "bottles" && batch.volumePerBottle && (
            <Badge>{batch.volumePerBottle} {batch.unit}</Badge>
          )}
          {batch.entryMode === "kits" && batch.testsPerKit && (
            <Badge>{batch.testsPerKit} {batch.unit}</Badge>
          )}
          {batch.entryMode === "boxes" && batch.unitsPerBox && (
            <Badge>{batch.unitsPerBox} {batch.unit}</Badge>
          )}

          <Badge className="text-xs" variant="outline">
            {maxContainers} {entryMode} available
          </Badge>
          {batch.expiryDate && (
            <Badge className="text-xs" variant="outline">
              Exp: {format(new Date(batch.expiryDate), "dd-MMM-yyyy")}
            </Badge>
          )}
        </div>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              const containers = getContainerQty();
              const sizePerUnit = getSizePerUnit();

              const payload: any = {
                itemId: batch.itemId,
                batchId: batch.id,
                entryMode,
                quantity: containers,     // containers
                sizePerUnit,              // per container
                issuedTo: data.issuedTo,
                issuedBy: currentUser?._id,
                issueDate: data.issueDate?.toISOString?.() ?? data.issueDate,
                remarks: data.remarks,
                ...(entryMode === "boxes" && { numberOfBoxes: data.numberOfBoxes, unitsPerBox: data.unitsPerBox }),
                ...(entryMode === "bottles" && { numberOfBottles: data.numberOfBottles, volumePerBottle: data.volumePerBottle }),
                ...(entryMode === "kits" && { numberOfKits: data.numberOfKits, testsPerKit: data.testsPerKit }),
              };

              onSubmit(payload);
              onClose();
            })}
            className="flex flex-col gap-3"
          >
            {/* Entry Mode */}
            <div>
              <FormLabel className="block mb-1">Quantity Entry Mode</FormLabel>
              <div className="grid grid-cols-4 gap-2">
                {(["total", "boxes", "bottles", "kits"] as EntryMode[]).map((mode) => (
                  <Button
                    key={mode}
                    type="button"
                    size="sm"
                    variant={entryMode === mode ? "default" : "outline"}
                    onClick={() => {
                      setEntryMode(mode);
                      form.setValue("entryMode", mode, { shouldValidate: true });
                    }}
                  >
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </Button>
                ))}
              </div>
            </div>

            {/* Mode-specific fields */}
            {entryMode === "total" && (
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
                        max={maxContainers}
                        value={field.value}
                        onChange={(e) =>
                          field.onChange(
                            Math.max(1, Math.min(Number(e.target.value || 0), maxContainers))
                          )
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {entryMode === "boxes" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="numberOfBoxes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Boxes *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            max={maxContainers}
                            value={field.value}
                            onChange={(e) =>
                              field.onChange(
                                Math.max(1, Math.min(Number(e.target.value || 0), maxContainers))
                              )
                            }
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="unitsPerBox"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Units per Box *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={1}
                            value={field.value}
                            onChange={(e) => field.onChange(Math.max(1, Number(e.target.value || 0)))}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="text-sm text-muted-foreground">
                  Total units to issue: {(form.watch("numberOfBoxes") || 0) * (form.watch("unitsPerBox") || 0)} {batch.unit}
                </div>
              </>
            )}

            {entryMode === "bottles" && (
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="numberOfBottles"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Number of Bottles *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={maxContainers}
                          value={field.value}
                          onChange={(e) =>
                            field.onChange(
                              Math.max(1, Math.min(Number(e.target.value || 0), maxContainers))
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="volumePerBottle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Volume per Bottle *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0.000001}
                          step="0.000001"
                          value={field.value}
                          onChange={(e) => field.onChange(Math.max(0.000001, Number(e.target.value || 0)))}
                        />
                      </FormControl>
                      <FormMessage />
                      {batch.volumePerBottle ? (
                        <div className="text-xs text-muted-foreground">
                          Stock bottle size: {batch.volumePerBottle} {batch.unit}
                        </div>
                      ) : null}
                    </FormItem>
                  )}
                />
              </div>
            )}

            {entryMode === "kits" && (
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="numberOfKits"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Number of Kits *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={maxContainers}
                          value={field.value}
                          onChange={(e) =>
                            field.onChange(
                              Math.max(1, Math.min(Number(e.target.value || 0), maxContainers))
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="testsPerKit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tests per Kit *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          value={field.value}
                          onChange={(e) => field.onChange(Math.max(1, Number(e.target.value || 0)))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {/* Common fields */}
            <FormField
              control={form.control}
              name="issuedTo"
              render={({ field }) => {
                // ✅ ADD DEBUGGING
                console.log("issuedTo field value:", field.value);
                console.log("Type of field value:", typeof field.value);

                return (
                  <FormItem>
                    <FormLabel>Issued To *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={String(field.value)} // ✅ Force string conversion
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={loadingUsers ? "Loading users..." : "Select user"} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {labUsers.map(user => (
                          <SelectItem key={user._id} value={String(user._id)}> {/* ✅ String conversion */}
                            👤 {user.name} 
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />

            {/* Issued By */}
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

            {/* Totals preview */}
            <div className="text-sm text-muted-foreground mt-2">
              <span className="font-medium">Preview:</span>{" "}
              {getContainerQty()} {entryMode}
              {entryMode !== "total" ? ` × ${getSizePerUnit()} ${batch.unit}` : ""}{" "}
              = <span className="font-semibold">{totalUnits}</span> {batch.unit}
            </div>

            <div className="flex gap-2 pt-4">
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

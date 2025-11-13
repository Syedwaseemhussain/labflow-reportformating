import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { CalendarIcon, Package, Calculator } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { fetchInventoryDropdownItems } from "@inventory/api/inventoryApi";

interface InventoryItem {
  id?: string;
  _id?: string;
  itemId?: string;
  name: string;
  type: string;
  category: string;
  unit?: string;          // UI only (server decides)
  color?: string;
  purchasedAs?: string;
  defaultVolume?: number; // optional hint
}

type EntryMode = "total" | "boxes" | "bottles" | "kits";

interface BatchFormData {
  itemId: string;
  batchNumber: string;
  quantity?: number;
  expiryDate?: Date;
  receivedDate?: Date;
  supplierName?: string;
  entryMode: EntryMode;

  // boxes
  numberOfBoxes?: number;
  unitsPerBox?: number;

  // bottles
  numberOfBottles?: number;
  volumePerBottle?: number;

  // kits
  numberOfKits?: number;
  testsPerKit?: number;

  // UI-only size label (not sent)
  size?: string;
}

// schema: DO NOT include "unit" here (server sets it)
const batchSchema = z.object({
  itemId: z.string().min(1, "Please select an item"),
  batchNumber: z.string().min(1, "Batch number is required"),
  // quantity is computed from mode; keep optional in form, validated by mode rules
  quantity: z.number().optional(),
  expiryDate: z.date().optional(),
  receivedDate: z.date().optional(),
  supplierName: z.string().optional(),
  entryMode: z.enum(["total", "boxes", "bottles", "kits"]),
  numberOfBoxes: z.number().optional(),
  unitsPerBox: z.number().optional(),
  numberOfBottles: z.number().optional(),
  volumePerBottle: z.number().optional(),
  numberOfKits: z.number().optional(),
  testsPerKit: z.number().optional(),
  size: z.string().optional(), // UI-only
}).superRefine((data, ctx) => {
  const mode = data.entryMode;

  if (mode === "total") {
    if (!data.quantity || data.quantity < 1) {
      ctx.addIssue({ code: "custom", message: "Quantity must be at least 1", path: ["quantity"] });
    }
  }

  if (mode === "boxes") {
    if (!data.numberOfBoxes || data.numberOfBoxes < 1) {
      ctx.addIssue({ code: "custom", message: "Number of boxes must be at least 1", path: ["numberOfBoxes"] });
    }
    if (!data.unitsPerBox || data.unitsPerBox < 1) {
      ctx.addIssue({ code: "custom", message: "Units per box must be at least 1", path: ["unitsPerBox"] });
    }
  }

  if (mode === "bottles") {
    if (!data.numberOfBottles || data.numberOfBottles < 1) {
      ctx.addIssue({ code: "custom", message: "Number of bottles must be at least 1", path: ["numberOfBottles"] });
    }
    if (!data.volumePerBottle || data.volumePerBottle <= 0) {
      ctx.addIssue({ code: "custom", message: "Volume per bottle must be greater than 0", path: ["volumePerBottle"] });
    }
  }

  if (mode === "kits") {
    if (!data.numberOfKits || data.numberOfKits < 1) {
      ctx.addIssue({ code: "custom", message: "Number of kits must be at least 1", path: ["numberOfKits"] });
    }
    if (!data.testsPerKit || data.testsPerKit < 1) {
      ctx.addIssue({ code: "custom", message: "Tests per kit must be at least 1", path: ["testsPerKit"] });
    }
  }
});

const sizeOptionsByCategory: Record<string, string[]> = {
  "Blood Collection": ["2ml", "3ml", "4ml", "5ml", "6ml", "10ml"],
  "Urine Collection": ["30ml", "60ml", "120ml", "150ml", "250ml"],
  "Tissue Collection": ["20ml", "40ml", "60ml"],
  "Microbiology Collection": ["1ml", "2ml", "5ml", "Standard Swab", "Pediatric Swab"],
  "Vials": ["1ml", "2ml", "5ml", "10ml", "20ml"],
  "Bottles": ["10ml", "20ml", "50ml", "100ml", "250ml", "500ml", "1L"],
  "Containers": ["30ml", "60ml", "120ml", "200ml", "500ml"],
  "Diagnostic Reagents": ["1ml", "5ml", "10ml", "20ml", "50ml", "100ml"],
  "Quality Control": ["1ml", "5ml", "10ml", "20ml"],
  "Calibrators": ["1ml", "2ml", "5ml", "10ml"],
  "Swabs": ["Standard", "Large", "Pediatric"],
  "Miscellaneous": [],
};

interface AddBatchDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void; // backend payload builder is inside this component
  availableItems: InventoryItem[];
  editBatch?: Partial<BatchFormData> | null;
}

export const AddBatchDialog = ({
  isOpen,
  onClose,
  onSubmit,
  availableItems,
  editBatch = null,
}: AddBatchDialogProps) => {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [itemSearchTerm, setItemSearchTerm] = useState("");
  const [selectedItemType, setSelectedItemType] = useState<string>("all");

  useEffect(() => {
    if (!availableItems?.length) {
      fetchInventoryDropdownItems()
        .then((data) => setItems(Array.isArray(data) ? data : data.items || []))
        .catch(console.error);
    } else {
      setItems(availableItems);
    }
  }, [availableItems]);

  const allItems = availableItems?.length ? availableItems : items;

  const form = useForm<BatchFormData>({
    resolver: zodResolver(batchSchema),
    defaultValues: {
      itemId: "",
      receivedDate: new Date(),
      entryMode: "total",
      quantity: 1,
      numberOfBoxes: undefined,
      unitsPerBox: undefined,
      numberOfBottles: undefined,
      volumePerBottle: undefined,
      numberOfKits: undefined,
      testsPerKit: undefined,
      ...editBatch,
    },
    mode: "onChange",
  });

  // when opening (edit / create)
  useEffect(() => {
    if (isOpen && editBatch && allItems.length) {
      const item = allItems.find(i =>
        String(i._id) === String(editBatch.itemId) ||
        String(i.itemId) === String(editBatch.itemId) ||
        String(i.id) === String(editBatch.itemId)
      );
      setSelectedItem(item || null);

      form.reset({
        ...editBatch,
        itemId: String(editBatch.itemId),
        receivedDate: editBatch.receivedDate ? new Date(editBatch.receivedDate as any) : new Date(),
        expiryDate: editBatch.expiryDate ? new Date(editBatch.expiryDate as any) : undefined,
        entryMode: (editBatch.entryMode as EntryMode) || "total",
      });
    } else if (isOpen && !editBatch) {
      setSelectedItem(null);
      setItemSearchTerm("");
      setSelectedItemType("all");
      form.reset({
        itemId: "",
        receivedDate: new Date(),
        entryMode: "total",
        quantity: 1,
        numberOfBoxes: undefined,
        unitsPerBox: undefined,
        numberOfBottles: undefined,
        volumePerBottle: undefined,
        numberOfKits: undefined,
        testsPerKit: undefined,
        size: "",
      });
    }
    // eslint-disable-next-line
  }, [isOpen, editBatch, allItems.length]);

  const watchedItemId = form.watch("itemId");
  const entryMode = form.watch("entryMode");
  const numberOfBoxes = form.watch("numberOfBoxes") || 0;
  const unitsPerBox = form.watch("unitsPerBox") || 0;
  const numberOfBottles = form.watch("numberOfBottles") || 0;
  const volumePerBottle = form.watch("volumePerBottle") || 0;
  const numberOfKits = form.watch("numberOfKits") || 0;
  const testsPerKit = form.watch("testsPerKit") || 0;

  // select item → defaults
  useEffect(() => {
    if (!watchedItemId) {
      setSelectedItem(null);
      return;
    }
    const item = allItems.find(
      i => String(i._id) === String(watchedItemId) ||
        String(i.itemId) === String(watchedItemId) ||
        String(i.id) === String(watchedItemId)
    );
    setSelectedItem(item || null);

    if (item) {
      // default entry mode
      if (item.type?.toLowerCase() === "reagent") form.setValue("entryMode", "bottles");
      else if (item.type?.toLowerCase() === "kit") form.setValue("entryMode", "kits");
      else if (item.purchasedAs?.toLowerCase().includes("box")) form.setValue("entryMode", "boxes");
      else form.setValue("entryMode", "total");

      // hint volume for liquids
      if (item.defaultVolume && (item.unit === "ml" || item.unit === "liters")) {
        form.setValue("volumePerBottle", item.defaultVolume);
      }
    }
    // eslint-disable-next-line
  }, [watchedItemId, allItems]);

  // sync container count into quantity field (used for 'total' only; other modes for UI preview)
  useEffect(() => {
    if (entryMode === "boxes") {
      form.setValue("quantity", numberOfBoxes > 0 ? Number(numberOfBoxes) : 0);
    }
  }, [entryMode, numberOfBoxes, unitsPerBox, form]);

  useEffect(() => {
    if (entryMode === "kits") {
      form.setValue("quantity", numberOfKits > 0 ? Number(numberOfKits) : 0);
    }
  }, [entryMode, numberOfKits, testsPerKit, form]);

  useEffect(() => {
    if (entryMode === "bottles") {
      form.setValue("quantity", numberOfBottles > 0 ? Number(numberOfBottles) : 0);
    }
  }, [entryMode, numberOfBottles, form]);

  const calculatedTotalBoxes = numberOfBoxes && unitsPerBox ? numberOfBoxes * unitsPerBox : 0;
  const calculatedTotalKits = numberOfKits && testsPerKit ? numberOfKits * testsPerKit : 0;
  const showBottlePreview = numberOfBottles > 0 && volumePerBottle > 0 && (selectedItem?.unit === "ml" || selectedItem?.unit === "liters");

  const itemTypes = ["all", ...new Set(allItems.map(item => item.type))];
  const filteredItems = allItems.filter(item => {
    const matchesType = selectedItemType === "all" || item.type === selectedItemType;
    const s = itemSearchTerm.toLowerCase();
    const matchesSearch =
      item.name?.toLowerCase().includes(s) ||
      (item.category && item.category.toLowerCase().includes(s));
    return matchesType && matchesSearch;
  });

  const handleClose = () => {
    form.reset({
      receivedDate: new Date(),
      entryMode: "total",
      quantity: 1,
      numberOfBoxes: undefined,
      unitsPerBox: undefined,
      numberOfBottles: undefined,
      volumePerBottle: undefined,
      numberOfKits: undefined,
      testsPerKit: undefined,
      size: "",
    });
    setSelectedItem(null);
    setItemSearchTerm("");
    setSelectedItemType("all");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={open => { if (!open) handleClose(); }}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            {editBatch ? "Update Inventory Batch" : "Add New Inventory Batch"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((data) => {
              // build payload exactly as backend expects
              const payload: any = {
                itemId: String(data.itemId),
                batchNumber: data.batchNumber.trim(),
                entryMode: data.entryMode,
                quantity: Number(data.quantity ?? 0), // containers or total (per mode)
                receivedDate: data.receivedDate?.toISOString?.(),
                expiryDate: data.expiryDate?.toISOString?.(),
                supplierName: data.supplierName?.trim() || undefined,
              };

              // DO NOT send "unit" (server decides)
              // DO NOT send "size" (server complains if it’s string/invalid)

              if (data.entryMode === "boxes") {
                payload.numberOfBoxes = Number(data.numberOfBoxes);
                payload.unitsPerBox = Number(data.unitsPerBox);
              } else if (data.entryMode === "bottles") {
                payload.numberOfBottles = Number(data.numberOfBottles);
                payload.volumePerBottle = Number(data.volumePerBottle);
              } else if (data.entryMode === "kits") {
                payload.numberOfKits = Number(data.numberOfKits);
                payload.testsPerKit = Number(data.testsPerKit);
              }

              // strip undefined/null/NaN
              Object.keys(payload).forEach((k) => {
                const v = (payload as any)[k];
                if (
                  v === undefined ||
                  v === null ||
                  (typeof v === "number" && !Number.isFinite(v))
                ) {
                  delete (payload as any)[k];
                }
              });

              onSubmit(payload);
            })}
            className="space-y-6"
          >
            {/* Item Type Filter */}
            <div className="space-y-2">
              <Label>Filter by Item Type (Optional)</Label>
              <Select value={selectedItemType} onValueChange={setSelectedItemType}>
                <SelectTrigger>
                  <SelectValue placeholder="All item types" />
                </SelectTrigger>
                <SelectContent>
                  {itemTypes.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t === "all" ? "All Item Types" : t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Item Selection */}
            <FormField
              control={form.control}
              name="itemId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Inventory Item *</FormLabel>
                  <Select
                    value={String(field.value)}
                    onValueChange={(val) => field.onChange(String(val))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an inventory item" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <div className="p-2">
                        <Input
                          placeholder="Search items..."
                          value={itemSearchTerm}
                          onChange={(e) => setItemSearchTerm(e.target.value)}
                          className="mb-2"
                        />
                      </div>
                      {filteredItems.map((item) => (
                        <SelectItem key={item._id || item.id} value={String(item._id || item.id)}>
                          <div className="flex items-center gap-2 w-full">
                            {item.color && (
                              <div
                                className="w-3 h-3 rounded-full border flex-shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                            )}
                            <div className="flex-1">
                              <div className="font-medium">{item.name}</div>
                              <div className="text-xs text-muted-foreground">{item.category}</div>
                            </div>
                            <Badge variant="secondary" className="ml-auto">
                              {item.type}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Item Summary */}
            {selectedItem && (
              <Card className="bg-muted/30">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Package className="h-4 w-4" />
                    Item Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Type:</span>
                      <p className="font-medium">{selectedItem.type}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Category:</span>
                      <p className="font-medium">{selectedItem.category}</p>
                    </div>
                    {selectedItem.color && (
                      <div>
                        <span className="text-muted-foreground">Color:</span>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="w-4 h-4 rounded border" style={{ backgroundColor: selectedItem.color }} />
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <Separator />

            {/* Batch Details */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Batch Information</h3>
              <FormField
                control={form.control}
                name="batchNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Batch/Lot Number *</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., LOT-2025-001" {...field} />
                    </FormControl>
                    <FormDescription>Typically found on the product box or label</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator />

            {/* Quantity Entry Mode (dynamic) */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Quantity Entry
              </h3>

              <FormField
                control={form.control}
                name="entryMode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Entry Mode</FormLabel>
                    <FormControl>
                      <RadioGroup onValueChange={field.onChange} value={field.value} className="flex flex-wrap gap-4">
                        <label className="flex items-center gap-2">
                          <RadioGroupItem value="total" id="total" />
                          <span>Direct total</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <RadioGroupItem value="boxes" id="boxes" />
                          <span>Boxes</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <RadioGroupItem value="bottles" id="bottles" />
                          <span>Bottles</span>
                        </label>
                        <label className="flex items-center gap-2">
                          <RadioGroupItem value="kits" id="kits" />
                          <span>Kits</span>
                        </label>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* total */}
              {entryMode === "total" && (
                <FormField
                  control={form.control}
                  name="quantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Quantity *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          placeholder="Enter total quantity"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* boxes */}
              {entryMode === "boxes" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="numberOfBoxes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Number of Boxes *</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              placeholder="e.g., 10"
                              {...field}
                              onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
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
                              min="1"
                              placeholder="e.g., 100"
                              {...field}
                              onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  {calculatedTotalBoxes > 0 && (
                    <Card className="bg-primary/5 border-primary/20">
                      <CardContent className="pt-4">
                        <div className="flex items-center gap-2 text-primary">
                          <Calculator className="h-4 w-4" />
                          <span className="font-medium">
                            You are adding {calculatedTotalBoxes.toLocaleString()} units (for reference)
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* bottles */}
              {entryMode === "bottles" && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="numberOfBottles" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Bottles *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            placeholder="e.g., 5"
                            {...field}
                            onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="volumePerBottle" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Volume per Bottle {selectedItem?.unit ? `(${selectedItem.unit})` : ""} *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="e.g., 10.5"
                            {...field}
                            onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  {showBottlePreview && (
                    <Card className="bg-primary/5 border-primary/20">
                      <CardContent className="pt-3 text-sm text-primary">
                        {numberOfBottles} × {volumePerBottle} {selectedItem?.unit || "ml"} = {(numberOfBottles * volumePerBottle).toLocaleString()} {selectedItem?.unit || "ml"} (for reference)
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* kits */}
              {entryMode === "kits" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="numberOfKits" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Number of Kits *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            placeholder="e.g., 5"
                            {...field}
                            onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="testsPerKit" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tests per Kit *</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            placeholder="e.g., 100"
                            {...field}
                            onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  {calculatedTotalKits > 0 && (
                    <Card className="bg-primary/5 border-primary/20">
                      <CardContent className="pt-4">
                        <div className="flex items-center gap-2 text-primary">
                          <Calculator className="h-4 w-4" />
                          <span className="font-medium">
                            You are adding {calculatedTotalKits.toLocaleString()} tests (for reference)
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </div>

            <Separator />

            {/* Dates */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Dates</h3>

              <div className="grid grid-cols-2 gap-4">

                {/* Expiry Date */}
                <FormField
                  control={form.control}
                  name="expiryDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Expiry Date</FormLabel>

                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground",
                              )}
                            >
                              {field.value ? format(field.value, "PPP") : "Select expiry date"}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>

                        {/* DARK THEME FIX */}
                        <PopoverContent
                          align="start"
                          className="w-auto p-0 bg-popover border-border shadow-lg"
                        >
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            fromYear={new Date().getFullYear()}
                            toYear={2050}
                            captionLayout="dropdown"
                            className="bg-background text-foreground"
                            classNames={{
                              caption_label: "hidden",
                            }}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>

                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Received Date */}
                <FormField
                  control={form.control}
                  name="receivedDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Received Date</FormLabel>

                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground",
                              )}
                            >
                              {field.value ? format(field.value, "PPP") : "Select received date"}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>

                        {/* DARK THEME FIX */}
                        <PopoverContent
                          align="start"
                          className="w-auto p-0 bg-popover border-border shadow-lg"
                        >
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={date => date > new Date()}
                            initialFocus
                            className="bg-background text-foreground pointer-events-auto"
                          />
                        </PopoverContent>
                      </Popover>

                      <FormMessage />
                    </FormItem>
                  )}
                />

              </div>
            </div>


            <Separator />

            {/* Supplier */}
            <FormField
              control={form.control}
              name="supplierName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Supplier Name (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., ABC Medical Supplies" {...field} />
                  </FormControl>
                  <FormDescription>Name of the company who provided this batch</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={!form.formState.isValid || form.formState.isSubmitting}>
                {editBatch ? "Update Stock" : "Save Stock"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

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
  id: string;
  _id?: string;
  itemId?: string;
  name: string;
  type: string;
  category: string;
  unit: string;
  color?: string;
}

interface BatchFormData {
  itemId: string;
  batchNumber: string;
  quantity: number;
  unit: string;
  expiryDate: Date;
  receivedDate: Date;
  supplierName?: string;
  volumePerContainer?: number;
  entryMode: "total" | "boxes";
  numberOfBoxes?: number;
  unitsPerBox?: number;
  size?: string;
}

const defaultUnitsByCategory: Record<string, string> = {
  "Blood Collection": "pieces",
  "Urine Collection": "ml",
  "Tissue Collection": "pieces",
  "Microbiology Collection": "pieces",
  "Vials": "pieces",
  "Bottles": "pieces",
  "Containers": "pieces",
  "Diagnostic Reagents": "units",
  "Quality Control": "units",
  "Calibrators": "units",
  "Swabs": "pieces",
  "Sample Item": "pieces",
  "Reagent/Kit": "units",
  "PPE/Consumable": "pieces",
  "Radiology Supply": "units"
};

const sizeOptionsByCategory = {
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

const batchSchema = z.object({
  itemId: z.string().min(1, "Please select an item"),
  batchNumber: z.string().min(1, "Batch number is required"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
  unit: z.string().min(1, "Unit is required"),
  expiryDate: z.date({ required_error: "Expiry date is required" }),
  receivedDate: z.date({ required_error: "Received date is required" }),
  supplierName: z.string().optional(),
  volumePerContainer: z.number().optional(),
  entryMode: z.enum(["total", "boxes"]),
  numberOfBoxes: z.number().optional(),
  unitsPerBox: z.number().optional(),
  size: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.entryMode === "boxes") {
    if (!data.numberOfBoxes || data.numberOfBoxes < 1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Number of boxes must be at least 1", path: ["numberOfBoxes"] });
    }
    if (!data.unitsPerBox || data.unitsPerBox < 1) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Units per box must be at least 1", path: ["unitsPerBox"] });
    }
  }
});

interface AddBatchDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: BatchFormData) => void;
  availableItems: InventoryItem[];
  editBatch?: BatchFormData | null;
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
        .then((data) => {
          //console.log("Fetched items:", data);
          setItems(Array.isArray(data) ? data : data.items || []);
        })
        .catch((err) => {
          console.error("Error fetching inventory items:", err);
        });
    }else {
         setItems(availableItems);
       }
  }, [availableItems]);


  const _availableItems = availableItems?.length ? availableItems : items;

  const form = useForm<BatchFormData>({
    resolver: zodResolver(batchSchema),
    defaultValues: {
      itemId: "",
      unit: "units",
      receivedDate: new Date(),
      quantity: 1,
      entryMode: "total",
      numberOfBoxes: 1,
      unitsPerBox: 1,
      ...editBatch,
    },
    mode: "onChange",
  });

  // Only one edit/add mode effect!
  useEffect(() => {
    if (isOpen && editBatch && _availableItems.length) {
        console.log("Available Items:", _availableItems);
        console.log("editBatch.itemId:", editBatch.itemId);
      const item = _availableItems.find(i =>
        String(i._id) === String(editBatch.itemId) ||
        String(i.itemId) === String(editBatch.itemId) ||
        String(i.id) === String(editBatch.itemId)
      );  console.log("Found Item:", item);
      setSelectedItemType(item?.type || "all");
      setSelectedItem(item || null);
      form.reset({
        ...editBatch,
        itemId: String(editBatch.itemId),
        receivedDate: editBatch.receivedDate ? new Date(editBatch.receivedDate) : new Date(),
        expiryDate: editBatch.expiryDate ? new Date(editBatch.expiryDate) : undefined,
      });
    } else if (isOpen && !editBatch) {
      setSelectedItemType("all");
      setSelectedItem(null);
      setItemSearchTerm("");
      form.reset({
        itemId: "",
        unit: "units",
        receivedDate: new Date(),
        quantity: 1,
        entryMode: "total",
        numberOfBoxes: 1,
        unitsPerBox: 1,
        size: "",
      });
    }
    // eslint-disable-next-line
  }, [isOpen, editBatch, _availableItems.length]);

  // Watch for itemId changes
  useEffect(() => {
    const id = form.getValues("itemId");
    if (id) {
      const item = _availableItems.find(
        i => String(i._id) === String(id) ||
             String(i.itemId) === String(id) ||
             String(i.id) === String(id)
      );
      setSelectedItem(item || null);
      if (item && form.getValues("unit") !== item.unit) {
        form.setValue("unit", item.unit || defaultUnitsByCategory[item.category] || "units", { shouldValidate: true });
      }
    } else {
      setSelectedItem(null);
    }
    // eslint-disable-next-line
  }, [form.watch("itemId"), _availableItems]);

  const entryMode = form.watch("entryMode");
  const numberOfBoxes = form.watch("numberOfBoxes");
  const unitsPerBox = form.watch("unitsPerBox");

  // Calculate total quantity for box mode
  const calculatedTotal = entryMode === "boxes" && numberOfBoxes && unitsPerBox
    ? numberOfBoxes * unitsPerBox
    : 0;

  // Update quantity in box mode
  useEffect(() => {
    if (entryMode === "boxes" && numberOfBoxes && unitsPerBox) {
      form.setValue("quantity", numberOfBoxes * unitsPerBox);
    }
  }, [entryMode, numberOfBoxes, unitsPerBox, form]);

  // Get unique item types for filtering
  const itemTypes = ["all", ...new Set(_availableItems.map(item => item.type))];

  // Filter items by type and search term
  const filteredItems = _availableItems.filter(item => {
    // Defensive: Ignore null/undefined category
    const matchesType = selectedItemType === "all" || item.type === selectedItemType;
    const matchesSearch =
      item.name?.toLowerCase().includes(itemSearchTerm.toLowerCase()) ||
      (item.category && item.category.toLowerCase().includes(itemSearchTerm.toLowerCase()));
    return matchesType && matchesSearch;
  });



  const handleClose = () => {
    form.reset({
      receivedDate: new Date(),
      quantity: 1,
      entryMode: "total",
      numberOfBoxes: 1,
      unitsPerBox: 1,
      size: "",
    });
    setSelectedItem(null);
    setItemSearchTerm("");
    setSelectedItemType("all");
    onClose();
  };

  useEffect(() => {
    if (!isOpen) handleClose();
    // eslint-disable-next-line
  }, [isOpen]);

  const showVolumeField = selectedItem?.unit === "ml" || selectedItem?.unit === "liters";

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
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

            {/* Item Type Filter */}
            <div className="space-y-2">
              <Label>Filter by Item Type (Optional)</Label>
              <Select value={selectedItemType} onValueChange={setSelectedItemType}>
                <SelectTrigger>
                  <SelectValue placeholder="All item types" />
                </SelectTrigger>
                <SelectContent>
                  {itemTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type === "all" ? "All Item Types" : type}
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
                    onValueChange={val => field.onChange(String(val))}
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
                      {filteredItems.map(item => (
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
                    <div>
                      <span className="text-muted-foreground">Unit:</span>
                      <p className="font-medium">{selectedItem.unit}</p>
                    </div>
                    {selectedItem.color && (
                      <div>
                        <span className="text-muted-foreground">Color:</span>
                        <div className="flex items-center gap-2 mt-1">
                          <div
                            className="w-4 h-4 rounded border"
                            style={{ backgroundColor: selectedItem.color }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Size Field */}
            {selectedItem && (() => {
              const options = sizeOptionsByCategory[selectedItem.category] || [];
              const selectedSize = form.watch("size") || "";
              if (options.length > 0) {
                return (
                  <FormField
                    control={form.control}
                    name="size"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Size / Volume <span className="text-destructive">*</span>
                        </FormLabel>
                        <Select
                          value={selectedSize}
                          onValueChange={val => {
                            if (val === "custom") field.onChange("");
                            else field.onChange(val);
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select size/volume" />
                          </SelectTrigger>
                          <SelectContent>
                            {options.map(opt => (
                              <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                            ))}
                            <SelectItem key="custom" value="custom">Other (enter manually)</SelectItem>
                          </SelectContent>
                        </Select>
                        {selectedSize === "custom" && (
                          <Input
                            className="mt-2"
                            placeholder="Enter custom size/volume"
                            value={field.value || ""}
                            onChange={e => field.onChange(e.target.value)}
                          />
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                );
              }
              return null;
            })()}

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
                      <Input placeholder="e.g., LOT-2024-001" {...field} />
                    </FormControl>
                    <FormDescription>
                      Typically found on the product box or label
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator />

            {/* Quantity Entry Mode */}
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
                    <FormLabel>How would you like to enter the quantity?</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="flex flex-col space-y-2"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="total" id="total" />
                          <Label htmlFor="total">Enter total units directly</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="boxes" id="boxes" />
                          <Label htmlFor="boxes">Enter by number of boxes</Label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {entryMode === "total" ? (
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
                          onChange={(e) => field.onChange(Number(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ) : (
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
                              onChange={(e) => field.onChange(Number(e.target.value))}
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
                              onChange={(e) => field.onChange(Number(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  {calculatedTotal > 0 && (
                    <Card className="bg-primary/5 border-primary/20">
                      <CardContent className="pt-4">
                        <div className="flex items-center gap-2 text-primary">
                          <Calculator className="h-4 w-4" />
                          <span className="font-medium">
                            You are adding {calculatedTotal.toLocaleString()} {selectedItem?.unit || 'units'}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Measuring Unit  </FormLabel>
                    <FormControl>
                      <Input {...field} readOnly className="bg-muted" value={field.value || "units"} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            {/* Volume per container */}
            {showVolumeField && (
              <FormField
                control={form.control}
                name="volumePerContainer"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Volume per Container ({selectedItem?.unit})</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.1"
                        placeholder="e.g., 10.5"
                        {...field}
                        onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                      />
                    </FormControl>
                    <FormDescription>
                      Volume of liquid in each container
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <Separator />

            {/* Dates */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Dates</h3>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="expiryDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Expiry Date *</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? format(field.value, "PPP") : "Select expiry date"}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) => date < new Date()}
                            initialFocus
                            className="pointer-events-auto"
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="receivedDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Received Date *</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? format(field.value, "PPP") : "Select received date"}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) => date > new Date()}
                            initialFocus
                            className="pointer-events-auto"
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
                  <FormDescription>
                    Name of the company or supplier who provided this batch
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!form.formState.isValid || form.formState.isSubmitting}
              >
                {editBatch ? "Update Stock" : "Save Stock"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  TestTube, Beaker, Shield, Zap, Wrench, Box,Info
} from "lucide-react";
import { addInventoryItem, updateInventoryItem } from "@inventory/api/inventoryApi";
import { toast } from "@/components/ui/use-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";


// --- INVENTORY COLORS ---
const inventoryColors = [
  { name: "Red", hex: "#FF4C4C" },
  { name: "Blue", hex: "#2962FF" },
  { name: "Yellow", hex: "#FFD600" },
  { name: "Green", hex: "#00C853" },
  { name: "Purple", hex: "#9C27B0" },
  { name: "Pink", hex: "#F06292" },
  { name: "Grey", hex: "#757575" },
  { name: "Black", hex: "#222" },
  { name: "Orange", hex: "#FF9800" },
  { name: "White", hex: "#F5F5F5" },
  { name: "Brown", hex: "#795548" },
  { name: "Gold", hex: "#FFD700" },
  { name: "Transparent", hex: "#D6EAF8" }
];

// --- ITEM TYPES ---
const itemTypes = [
  {
    value: "Sample Item",
    label: "Sample Item",
    icon: TestTube,
    description: "Blood tubes, urine containers, swabs",
    color: "text-lab-blue"
  },
  {
    value: "Reagent",
    label: "Reagent",
    icon: Beaker,
    description: "Test reagents",
    color: "text-lab-teal"
  },
  {
      value: "Kit",
      label: "Kit",
      icon: Box,
      description: "Diagnostic kits",
      color: "text-purple-600"
  },
  {
    value: "PPE/Consumable",
    label: "PPE/Consumable",
    icon: Shield,
    description: "Gloves, masks, disposables",
    color: "text-lab-green"
  },
  {
    value: "Radiology Supply",
    label: "Radiology Supply",
    icon: Zap,
    description: "X-ray films, contrast media",
    color: "text-amber-600"
  },
  {
    value: "Equipment/Instrument",
    label: "Equipment/Instrument",
    icon: Wrench,
    description: "Medical equipment and instruments",
    color: "text-purple-600"
  },
  {
    value: "Other",
    label: "Other",
    icon: Box,
    description: "Miscellaneous items",
    color: "text-gray-600"
  }
];

// --- CATEGORY OPTIONS ---
const categoryOptions = {
  "Sample Item": [
    "Blood Collection", "Urine Collection", "Tissue Collection", "Microbiology Collection"
  ],
  "Reagent": [
    "Diagnostic Reagents", "Quality Control", "Calibrators"
  ],
  "Kit": [
      "Diagnostic Kits", "Rapid Test Kits", "PCR Kits"
  ],
  "PPE/Consumable": [
    "Personal Protective Equipment", "Disposables", "Cleaning Supplies", "General Consumables"
  ],
  "Radiology Supply": [
    "Imaging Supplies", "Contrast Agents", "Film Processing", "Equipment Accessories"
  ],
  "Equipment/Instrument": [
    "Analyzers", "Centrifuges", "Microscopes", "Incubators", "Other Equipment"
  ],
  "Other": ["General", "IT Supplies", "Miscellaneous"]
};

// Dynamic units for each item type
const thresholdUnitsMap = {
  "Sample Item": "pieces",
  "Reagent": "bottles/vials",
  "Kit": "kits",
  "PPE/Consumable": "pieces",
  "Radiology Supply": "units",
  "Equipment/Instrument": "units",
  "Other": "units"
};

const entryModeOptionsMap = {
  "Sample Item": [
    { value: "pieces", label: "Pieces/Units" },
    { value: "boxes", label: "Boxes (with units per box)" }
  ],
  "Reagent": [
      { value: "pieces", label: "Bottles/Vials" },
      { value: "boxes", label: "Packs (with bottles per pack)" }
    ],
  "Kit": [
      { value: "kits", label: "Kits" },
      { value: "boxes", label: "Boxes (with kits per box)" }
  ],
  "PPE/Consumable": [
    { value: "pieces", label: "Pieces/Units" },
    { value: "boxes", label: "Boxes (with units per box)" }
  ],
  "Radiology Supply": [
    { value: "pieces", label: "Pieces" },
    { value: "boxes", label: "Boxes (with units per box)" }
  ],
  "Equipment/Instrument": [
    { value: "pieces", label: "Units" }
  ],
  "Other": [
    { value: "pieces", label: "Units" }
  ]
};


// -------- DIALOG COMPONENT --------
export function AddInventoryItemDialog({
  isOpen,
  onClose,
  onAddItem,
  editItem,
  onUpdateItem,
  inventoryItems = [],
  token,
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [categoryInput, setCategoryInput] = useState("");
  const [color, setColor] = useState("");
  const [showCatDropdown, setShowCatDropdown] = useState(false);
  const [lowStockThreshold, setLowStockThreshold] = useState(editItem?.lowStockThreshold || 5);
  const [defaultEntryMode, setDefaultEntryMode] = useState(editItem?.defaultEntryMode || "pieces");
  const thresholdUnit = type ? thresholdUnitsMap[type] || "units" : "units";
  const entryModeOptions = entryModeOptionsMap[type] || [
    { value: "pieces", label: "Units" }
  ];
  // --- Available units (default + dynamic) ---

  const [units, setUnits] = useState(["ml", "vial", "kit", "strip"]);
  const [unitInput, setUnitInput] = useState("");
  const [unitLoading, setUnitLoading] = useState(false);

  const [purchasedAs, setpurchasedAs] = useState(["piece",  "Bottles", "Box", "Carton"]);
  const [purchasedAsInput, setPurchasedAsInput] = useState("");



  // --- New: loading and error state for API ---
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");


  // Helper to add a new unit (auto-save to backend)
  const handleAddUnit = async (newUnit) => {
    setUnitLoading(true);
    try {
      // await apiClient.post("/units", { unit: newUnit }); // Enable if backend available
      setUnits(prev => prev.includes(newUnit) ? prev : [...prev, newUnit]);
      setUnit(newUnit);
    } finally {
      setUnitLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (editItem) {
        setType(editItem.type || "");
        setCategoryInput(editItem.category || "");
        setName(editItem.name || "");
        setColor(editItem.color || "");
        setPurchasedAsInput(editItem?.purchasedAs || "");
        setUnitInput(editItem?.unit || "");
        setLowStockThreshold(editItem.lowStockThreshold ?? 5);
        setDefaultEntryMode(editItem.defaultEntryMode || "pieces");
      } else {
        setName(""); setType(""); setCategoryInput(""); setColor("");
        setLowStockThreshold(5);
        setDefaultEntryMode("pieces");
      }
      setError("");
      setLoading(false);
    }
  }, [isOpen, editItem]);

  const filteredCategories =
    type && categoryOptions[type]
      ? categoryOptions[type].filter(
          (cat) =>
            cat.toLowerCase().includes(categoryInput.toLowerCase()) &&
            cat !== categoryInput
        )
      : [];

  const selectedTypeData = itemTypes.find(t => t.value === type);
  const isColorRequired = type === "Sample Item";
  // --- Connect to backend ---
  const handleSubmit = async () => {
    setLoading(true);
    setError("");

    // Duplicate check (frontend)
      const duplicate = inventoryItems.find(
        i =>
          i.name.trim().toLowerCase() === name.trim().toLowerCase() &&
          i.type === type &&
          i.category.trim().toLowerCase() === categoryInput.trim().toLowerCase()
      );
      if (duplicate && (!editItem || duplicate._id !== editItem._id)) {
        setError("Duplicate item already exists!");
        setLoading(false);
        return;
      }

    try {
      if (!name || !type || !categoryInput || (isColorRequired && !color)) {
        setError("All fields are required.");
        setLoading(false);
        return;
      }
      const payload = { name, type, category: categoryInput,
          color: isColorRequired ? color : undefined, lowStockThreshold: lowStockThreshold, defaultEntryMode, unit: unitInput,purchasedAs: purchasedAsInput };

      if (editItem && onUpdateItem) {
        const updated = await updateInventoryItem(editItem._id, payload, token);
        onUpdateItem(updated); // parent should refresh table etc.
        toast && toast({ description: "Inventory item updated!" });
      } else {
        const created = await addInventoryItem(payload, token);
        onAddItem && onAddItem(created); // parent should refresh table etc.
        toast && toast({ description: "Inventory item added!" });
      }
      onClose();
    } catch (err) {
        toast({
          title: "Error",
          description:
            err?.response?.data?.message
              ? Array.isArray(err.response.data.message)
                ? err.response.data.message.join(", ")
                : err.response.data.message
              : err.message || "Failed to apply correction",
          variant: "destructive",
        });
      }
   finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b border-border pb-4">
          <DialogTitle className="text-2xl font-semibold text-foreground flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-lab-lightBlue flex items-center justify-center">
              <Box className="h-5 w-5 text-lab-blue" />
            </div>
            {editItem ? "Edit Inventory Item" : "Add New Inventory Item"}
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-6 py-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-foreground border-b border-border pb-2">
              Basic Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Item Type */}
              <div className="space-y-2">
                <Label htmlFor="type" className="text-sm font-medium text-foreground">
                  Item Type <span className="text-destructive">*</span>
                </Label>
                <Select value={type} onValueChange={setType} disabled={loading}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Select item type" />
                  </SelectTrigger>
                  <SelectContent>
                    {itemTypes.map(itemType => (
                      <SelectItem key={itemType.value} value={itemType.value}>
                        <div className="flex items-center gap-3">
                          <itemType.icon className={`h-5 w-5 ${itemType.color}`} />
                          <div>
                            <div className="font-medium text-foreground">{itemType.label}</div>
                            <div className="text-xs text-muted-foreground">{itemType.description}</div>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* Category Input */}
               <div className="space-y-2 relative">
                 <Label htmlFor="category" className="text-sm font-medium text-foreground">
                    Category <span className="text-destructive">*</span>
                 </Label>
                 <Input
                     id="category"
                     value={categoryInput}
                     onChange={e => { setCategoryInput(e.target.value); setShowCatDropdown(true); }}
                     onFocus={() => setShowCatDropdown(true)}
                     onBlur={() => setTimeout(() => setShowCatDropdown(false), 150)}
                     placeholder="Type or select category"
                     autoComplete="off"
                     disabled={!type || loading}
                     className="h-11"
                 />
                   {showCatDropdown && type && filteredCategories.length > 0 && (
                     <div className="absolute z-40 mt-1 w-full bg-popover border border-border rounded-md shadow-lg max-h-40 overflow-y-auto">
                        {filteredCategories.map(cat => (
                          <div
                            key={cat}
                            className="px-4 py-2 hover:bg-accent cursor-pointer transition-colors text-foreground"
                            onMouseDown={() => { setCategoryInput(cat); setShowCatDropdown(false); }}
                          >
                             {cat}
                          </div>
                        ))}
                     </div>
                   )}
               </div>
            </div>
          </div>
          {/* Classification */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-foreground border-b border-border pb-2">
              Classification
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

              {/* Item Name */}
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium text-foreground">
                  Item Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Enter item name"
                  className="h-11"
                  disabled={loading}
                />
              </div>

              {/* Color Picker */}
              <div className="space-y-2">
                <Label htmlFor="color" className="text-sm font-medium text-foreground">
                  Color <span className="text-destructive">*</span>
                </Label>
                <Select value={color} onValueChange={setColor} disabled={loading||!isColorRequired}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder="Select color" />
                  </SelectTrigger>
                  <SelectContent>
                    {isColorRequired ? inventoryColors.map(col => (
                      <SelectItem key={col.name} value={col.hex}>
                        <div className="flex items-center gap-2">
                          <span className="inline-block w-4 h-4 rounded-full border" style={{ background: col.hex }} />
                          {col.name}
                        </div>
                      </SelectItem>
                    )): (
                      <div className="px-4 py-2 text-muted-foreground">Not required for this type</div>
                    )}
                  </SelectContent>
                </Select>
              </div>
              {/* Quantity Unit field */}
              <div className="space-y-2">
                <Label htmlFor="unit" className="text-sm font-medium text-foreground">
                  Purchased as <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Input
                    list="purchasedAs"
                    id="purchased-As"
                    value={purchasedAsInput }
                    onChange={e => {
                      setPurchasedAsInput(e.target.value);
                    }}
                    onBlur={() => {
                        const val = purchasedAsInput.trim();
                        if (val) {
                          if (!purchasedAs.includes(val)) {
                            setpurchasedAs(prev => [...prev, val]);
                            //setPurchasedAsInput(val);
                          }
                        }
                        setPurchasedAsInput(val);
                    }}
                    placeholder="Select or add unit (e.g. Pack, Box, Corton)"
                    className="h-11"
                    disabled={loading || unitLoading}
                    autoComplete="off"
                  />
                  <datalist id="purchasedAs">
                    {purchasedAs.map(u => (
                      <option value={u} key={u} />
                    ))}
                  </datalist>
                  {unitLoading && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">Saving...</span>}
                </div>
                <div className="text-xs text-muted-foreground">
                  Select or type new unit (like “piece”, “Box”, “Pack”, “Carton”). New units are saved for future.
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="unit" className="text-sm font-medium text-foreground">
                  Measuring Unit <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Input
                    list="unit-list"
                    id="unit"
                    value={unitInput }
                    onChange={e => {
                      setUnitInput(e.target.value);
                    }}
                    onBlur={() => {
                        const val = unitInput.trim();
                        if (val) {
                          if (!units.includes(val)) {
                            handleAddUnit(val);
                            setUnit(val);
                          }
                        }else if (val) {
                               setUnit(val);
                        }
                        setUnitInput(val);
                    }}
                    placeholder="Select or add unit (e.g. piece, ml, bottle)"
                    className="h-11"
                    disabled={loading || unitLoading}
                    autoComplete="off"
                  />
                  <datalist id="unit-list">
                    {units.map(u => (
                      <option value={u} key={u} />
                    ))}
                  </datalist>
                  {unitLoading && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">Saving...</span>}
                </div>
                <div className="text-xs text-muted-foreground">
                  Select or type new unit (like “ml”,"g", "L", “vial”, “bottle”, “kit”). New units are saved for future.
                </div>
              </div>
            </div>

            {/* NEW: Low Stock & Entry Mode Side by Side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
              {/* Low Stock Threshold */}
              <div className="space-y-2">
                <Label htmlFor="lowStockThreshold" className="text-sm font-medium text-foreground flex items-center gap-1">
                  Low Stock Alert at
                  <span className="font-semibold">({thresholdUnit})</span>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span tabIndex={0} className="ml-1 text-muted-foreground cursor-pointer">
                          <Info className="h-4 w-4" />
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="z-50">
                        <div className="max-w-xs text-xs text-left">
                          {type === "Reagent/Kit"
                            ? "For reagents/kits, enter number of vials/bottles to alert on (e.g., 3)."
                            : type === "Sample Item"
                            ? "For tubes or containers, enter the number of pieces (e.g., 50) at which alert should show."
                            : "Set the quantity threshold to receive a low stock alert."}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </Label>
                <Input
                  id="lowStockThreshold"
                  type="number"
                  value={lowStockThreshold}
                  onChange={e => setLowStockThreshold(Number(e.target.value))}
                  min={1}
                  className="h-11"
                  placeholder={
                    type === "Sample Item" ? "e.g. 50"
                    : type === "Reagent/Kit" ? "e.g. 3"
                    : "e.g. 5"
                  }
                  disabled={loading}
                />
                <div className="text-xs text-muted-foreground">
                  Set an alert when stock goes below this level.
                </div>

              </div>
              {/* Entry Mode Radio */}
              <div className="space-y-2">
                <Label htmlFor="defaultEntryMode" className="text-sm font-medium text-foreground">
                  Default Entry Mode
                </Label>
                <div className="flex gap-6 mt-2">
                  {entryModeOptions.map(opt => (
                    <label className="flex items-center gap-2 cursor-pointer" key={opt.value}>
                      <input
                        type="radio"
                        name="defaultEntryMode"
                        value={opt.value}
                        checked={defaultEntryMode === opt.value}
                        onChange={() => setDefaultEntryMode(opt.value)}
                        className="accent-primary"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
                <div className="text-xs text-muted-foreground">
                  Default way to add stock for this item.
                </div>
              </div>

            </div>
          </div>


          {/* Type Info Card */}
          {selectedTypeData && (
            <div className="rounded-lg border border-border bg-lab-lightBlue/20 p-4">
              <div className="flex items-center gap-3 mb-2">
                <selectedTypeData.icon className={`h-6 w-6 ${selectedTypeData.color}`} />
                <span className="font-semibold text-foreground">{selectedTypeData.label}</span>
              </div>
              <p className="text-sm text-muted-foreground">{selectedTypeData.description}</p>
            </div>
          )}

          {/* Error display */}
          {error && (
            <div className="text-destructive font-medium py-2">{error}</div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-border">
          <Button variant="outline" onClick={onClose} className="min-w-[100px]" disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              !name ||
              !type ||
              !categoryInput ||
              (isColorRequired && !color) || // Only for Sample Item!
              loading
            }
            className="min-w-[120px] bg-lab-blue hover:bg-lab-blue/90"
            loading={loading ? 1 : undefined}
          >
            {editItem ? "Update Item" : "Add Item"}
          </Button>

        </div>
      </DialogContent>
    </Dialog>
  );
}
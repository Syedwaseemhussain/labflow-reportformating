import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import { parameterSchema } from "@/modules/labs/schemas/parameterSchema";
import ReferenceRangeEditor from "@labs/components/lab-tests/ReferenceRangeEditor";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { useLabProfile } from "@/hooks/useLabProfile";


const testSchema = z.object({
  testType: z.string().min(1, "Test type is required"),
  testCategory: z.string().min(1, "Test category is required"),
  testName: z.string().min(1, "Test name is required"),
  price: z.number().gt(0, "Price must be greater than 0"),
  timeRequired: z.string().min(1, "Time required is required"),
  instructions: z.string().optional(),
  isActive: z.boolean(),
});

type TestFormValues = z.infer<typeof testSchema>;

interface AddEditTestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fetchTests: () => void;
  editingTest?: any;
  parameters: any[];
  setParameters: (data: any[]) => void;
}

const categoryMap: Record<string, string[]> = {
  Pathology: [
    "Biochemistry",
    "Hematology",
    "Microbiology",
    "Serology",
    "Molecular Biology",
    "Immunology",
    "Histopathology",
    "Cytology",
  ],
  Radiology: [
    "X-Ray",
    "Ultrasound",
    "CT Scan",
    "MRI",
    "Mammography",
    "Doppler",
    "Fluoroscopy",
    "ECHO",
  ],
};

const testNameMap: Record<string, Record<string, string[]>> = {
  Pathology: {
    Hematology: ["CBC", "ESR", "Platelet Count"],
    Biochemistry: ["Blood Sugar", "Lipid Profile", "Liver Function Test"],
    Serology: ["CRP", "Widal", "Typhidot"],
    Microbiology: ["AFB Culture", "Gram Stain", "Zinc Sulfate"],
    Cytology: ["FNAC", "Pap Smear"],
    Immunology: ["ANA", "RF", "ASO"],
    "Molecular Biology": ["PCR Hep B", "PCR COVID", "GeneXpert TB", "PCR HCV"],
    Histopathology: ["Tissue Biopsy", "Skin Punch"],
  },
  Radiology: {
    "X-Ray": ["X-Ray Chest", "X-Ray Spine", "X-Ray Wrist"],
    Ultrasound: ["Abdominal Ultrasound", "Pelvis Scan", "NT Scan"],
    "CT Scan": ["CT Brain", "CT Abdomen"],
    MRI: ["MRI Brain", "MRI Spine"],
    Mammography: ["Screening Mammo", "Diagnostic Mammo"],
    Doppler: ["Carotid Doppler", "DVT Screening"],
    Fluoroscopy: ["Barium Meal", "HSG"],
    ECHO: ["2D Echo", "Stress Echo"],
  },
};

export function AddEditTestDialog({
  open,
  onOpenChange,
  fetchTests,
  editingTest,
  parameters,
  setParameters,
}: AddEditTestDialogProps) {
  const { toast } = useToast();
  const form = useForm<TestFormValues>({
    resolver: zodResolver(testSchema),
    defaultValues: {
      testType: "",
      testCategory: "",
      testName: "",
      price: 0,
      timeRequired: "",
      instructions: "",
      isActive: true,
    },
  });

  const { lab, loading: labLoading } = useLabProfile();
  const departments = lab?.departments || [];
  const [aliases, setAliases] = useState<string[]>([]);
  const [aliasSuggestions, setAliasSuggestions] = useState<string[]>([]);
  const selectedDept = form.watch("testType");
  const selectedCategory = form.watch("testCategory");
  const [testNameSuggestions, setTestNameSuggestions] = useState<string[]>([]);
  const [paramErrors, setParamErrors] = useState<{ [key: number]: any }>({});
  const [inventoryList, setInventoryList] = useState<any[]>([]);

  // --- In your component state at the top:
  const [sampleItems, setSampleItems] = useState<{ itemId: string, quantity: number }[]>([]);
  const [reagentItems, setReagentItems] = useState<{ itemId: string, quantity: number }[]>([]);

  // Filtered inventory options:
  const sampleOptions = inventoryList.filter(i => i.type === "Sample Item");
  const reagentOptions = inventoryList.filter(i =>
    (selectedDept === "Pathology" && i.type !== "Sample Item") ||
    (selectedDept === "Radiology" && i.type === "Radiology Supply")
  );



  useEffect(() => {
    if (selectedDept && selectedCategory) {
      const suggestions = testNameMap[selectedDept]?.[selectedCategory] || [];
      setTestNameSuggestions(suggestions);
    } else {
      setTestNameSuggestions([]);
    }
  }, [selectedDept, selectedCategory]);

// Inventory fetch
  useEffect(() => {
    if (open) {
      apiClient.get("/inventory")
        .then(res => setInventoryList(res.data || []))
        .catch(() => setInventoryList([]));
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (editingTest) {
      if (!inventoryList.length) return;
      form.reset({
        testType: editingTest.testType || "",
        testCategory: editingTest.testCategory || "",
        testName: editingTest.testName || "",
        price: editingTest.price || 0,
        timeRequired: editingTest.timeRequired || "",
        instructions: editingTest.instructions || "",
        isActive: editingTest.isActive ?? true,
      });
      const short = editingTest.shortNames || [];
      const alias = editingTest.aliases || [];
      setAliases(Array.from(new Set([...short, ...alias])));
      setParameters(editingTest.parameters || []);
      // 🟦 Inventory block
     if (inventoryList.length) {
      const inv = editingTest.requiredInventory || [];
      setSampleItems(inv.filter(i => {
        const found = inventoryList.find(ii => ii._id === i.itemId);
        return found?.type === "Sample Item";
      }));
      setReagentItems(inv.filter(i => {
        const found = inventoryList.find(ii => ii._id === i.itemId);
        return found?.type !== "Sample Item";
      }));
     }
    } else {
      form.reset();
      setAliases([]);
      setParameters([]);
      setSampleItems([]);
      setReagentItems([]);
    }
    // 👇 inventoryList dependency zaroor dalain!
  }, [editingTest, inventoryList]);


  useEffect(() => {
    const subscription = form.watch((values) => {
      if (!editingTest && values.testName?.trim()) {
        fetchAliasSuggestions(values.testName.trim(), true);
      }
    });
    return () => subscription.unsubscribe?.();
  }, [form, editingTest]);

  const fetchAliasSuggestions = async (input: string, autoSet = false) => {
    if (!input) return;

    try {
      const [labRes, globalRes] = await Promise.all([
        apiClient.get(`/lab-tests/aliases?search=${input}`),
        apiClient.get(`/global-tests/suggest-aliases?search=${input}`),
      ]);

      const combined = [...(labRes.data || []), ...(globalRes.data || [])];
      const unique = Array.from(new Set(combined.map((s: string) => s.trim())));

      setAliasSuggestions(unique);

      if (autoSet && unique.length > 0) {
        setAliases(unique);
      }
    } catch (err) {
      console.warn("❌ Failed to fetch aliases:", err);
      setAliasSuggestions([]);
    }
  };

    const validateParameters = (params: any[]) => {
      const errors: any = {};
      params.forEach((param, i) => {
        const result = parameterSchema.safeParse(param);
        if (!result.success) {
          errors[i] = {};
          result.error.errors.forEach(e => {
            errors[i][e.path[0] as string] = e.message;
          });
        }
      });
      return errors;
    };


  const handleSubmit = async (values: TestFormValues) => {
      // 1. Inventory validation
      const hasInvalid = (arr: any[]) => arr.some(item => !item.itemId || item.quantity < 1);
          if (hasInvalid(sampleItems) || hasInvalid(reagentItems)) {
            toast({ title: "Please select valid sample/reagent items and quantity.", variant: "destructive" });
            return;
      }

        // 2. Parameter validation
     const paramErrors = validateParameters(parameters);
     setParamErrors(paramErrors);
     if (Object.keys(paramErrors).length > 0) {
       toast({
         title: "Validation failed",
         description: "Please fix the highlighted reference range errors.",
         variant: "destructive",
       });
       return; // ❌ Stop here if parameters are invalid!
     }

    // 3. Prepare and send payload
    const payload = {
      ...values,
      price: Number(values.price),
      parameters,
      aliases,
      requiredInventory: [...sampleItems, ...reagentItems]

    };

    try {
      if (editingTest?._id) {
        await apiClient.patch(`/lab-tests/${editingTest._id}`, payload);
      } else {
        await apiClient.post(`/lab-tests`, payload);
      }

      toast({ title: "Test Saved Successfully" });
      fetchTests();
      onOpenChange(false);
    } catch (err: any) {
      toast({
        title: "Failed to Save Test!",
        description: err?.response?.data?.message || "Something went wrong.",
        variant: "destructive",
      });
    }
  };



  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      onOpenChange(isOpen);
      if (!isOpen) {
        form.reset();
        setAliases([]);
        setParameters([]);
        setSampleItems([]);
        setReagentItems([]);
      }
    }}>
      <DialogContent className="sm:max-w-[850px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingTest ? "Edit Test" : "Add New Test"}</DialogTitle>
          <DialogDescription>
            {editingTest ? "Update the test details and ranges." : "Create a new test."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="testType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {departments.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="testCategory"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Test Category</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} disabled={!selectedDept}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {(categoryMap[selectedDept] || []).map((cat) => (
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="testName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Test Name</FormLabel>
                    <FormControl>
                      <>
                        <Input {...field} list="testNameSuggestions" placeholder="Enter test name" />
                        <datalist id="testNameSuggestions">
                          {testNameSuggestions.map((name) => (
                            <option key={name} value={name} />
                          ))}
                        </datalist>
                      </>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormItem>
                <FormLabel>Aliases</FormLabel>
                <Autocomplete
                  multiple
                  freeSolo
                  filterSelectedOptions
                  options={aliasSuggestions}
                  value={aliases}
                  onInputChange={(e, value) => fetchAliasSuggestions(value)}
                  onChange={(e, value) => setAliases(value as string[])}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      placeholder="Add or select aliases"
                      variant="outlined"
                    />
                  )}
                />
              </FormItem>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Enter test price"
                        value={isNaN(field.value) || field.value === 0 ? "" : field.value}
                        onChange={(e) => {
                          const val = e.target.value;
                          field.onChange(val === "" ? NaN : Number(val));
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="timeRequired"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Time Required</FormLabel>
                    <FormControl>
                      <Input {...field} list="timeRequiredSuggestions" placeholder="e.g. 24 hours" />
                    </FormControl>
                    <datalist id="timeRequiredSuggestions">
                      <option value="1 hour" />
                      <option value="2 hours" />
                      <option value="4 hours" />
                      <option value="6 hours" />
                      <option value="24 hours" />
                      <option value="48 hours" />
                    </datalist>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>


            <FormField
              control={form.control}
              name="instructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Instructions</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Optional test instructions" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between border p-3 rounded-md">
                  <div>
                    <FormLabel>Status</FormLabel>
                    <div className="text-xs">{field.value ? "Active" : "Inactive"}</div>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            {selectedDept && selectedDept !== "Radiology" && (
              <Card>
                <CardHeader><CardTitle>Reference Ranges</CardTitle></CardHeader>
                <CardContent>
                  <ReferenceRangeEditor
                    parameters={parameters}
                    onChange={(updated) => setParameters(updated)}
                    testCategory={selectedCategory}
                    errors={paramErrors}
                  />
                </CardContent>
              </Card>
            )}

        {/* Sample Collection Block */}
       {selectedDept === "Pathology" && (
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>Sample Collection Items</CardTitle>
          </CardHeader>
          <CardContent>
            {sampleItems.map((item, idx) => {
              const selected = sampleOptions.find(i => i._id === item.itemId);
              return (
                <div key={idx} className="flex gap-2 items-center mb-2">
                  {/* Inventory Dropdown */}
                  <Select
                    value={item.itemId}
                    onValueChange={val =>
                      setSampleItems(items =>
                        items.map((it, i) => i === idx ? { ...it, itemId: val } : it)
                      )
                    }
                  >
                    <SelectTrigger className="w-64">
                      <SelectValue placeholder="Select item" />
                    </SelectTrigger>
                    <SelectContent>
                      {sampleOptions.map(inv => (
                        <SelectItem key={inv._id} value={inv._id}>
                          {inv.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {/* Unit (readonly) */}
                  <span className="w-20 text-center">
                    {selected?.unit || "-"}
                  </span>
                  {/* Quantity */}
                  <Input
                    type="number"
                    className="w-24"
                    min={1}
                    value={item.quantity}
                    onChange={e =>
                      setSampleItems(items =>
                        items.map((it, i) => i === idx ? { ...it, quantity: Number(e.target.value) } : it)
                      )
                    }
                  />
                  {/* Remove button */}
                  <Button
                    variant="ghost"
                    className="text-destructive"
                    type="button"
                    onClick={() =>
                      setSampleItems(items => items.filter((_, i) => i !== idx))
                    }
                  >
                    ×
                  </Button>
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              onClick={() => setSampleItems(items => [...items, { itemId: "", quantity: 1 }])}
              className="mt-2"
            >
              + Add Sample Item
            </Button>
          </CardContent>
        </Card>
      )}

        {/* Reagent/Chemical Usage Block */}
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>
                  {selectedDept === "Radiology"
                    ? "Radiology Supplies / Consumables"
                    : "Chemical / Reagent Usage"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {reagentItems.map((item, idx) => {
              const selected = reagentOptions.find(i => i._id === item.itemId);
              return (
                <div key={idx} className="flex gap-2 items-center mb-2">
                  {/* Inventory Dropdown */}
                  <Select
                    value={item.itemId}
                    onValueChange={val =>
                      setReagentItems(items =>
                        items.map((it, i) => i === idx ? { ...it, itemId: val } : it)
                      )
                    }
                  >
                    <SelectTrigger className="w-64">
                      <SelectValue placeholder="Select item" />
                    </SelectTrigger>
                    <SelectContent>
                      {reagentOptions.map(inv => (
                        <SelectItem key={inv._id} value={inv._id}>
                          {inv.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {/* Unit (readonly) */}
                  <div className="flex flex-col w-32">
                          <span className="font-semibold">{selected?.unit || "-"}</span>
                          {selected?.volumePerContainer &&
                            <span className="text-xs text-muted-foreground">
                              ({selected.volumePerContainer} ml/{selected.unit?.toLowerCase().replace(/s$/, '')})
                            </span>
                          }
                  </div>
                  {/* Quantity */}
                  <Input
                    type="number"
                    className="w-24"
                    min={0.01}
                    step="any"
                    value={
                      typeof item.quantityPerTest === "number" && !isNaN(item.quantityPerTest)
                        ? item.quantityPerTest
                        : ""
                    }
                    placeholder={
                      selected?.unit === "Bottles"
                        ? "e.g. 0.02"
                        : selected?.unit === "ml"
                        ? "e.g. 2"
                        : "Required"
                    }
                    onChange={e =>
                      setReagentItems(items =>
                        items.map((it, i) =>
                          i === idx
                            ? {
                                ...it,
                                quantityPerTest:
                                  e.target.value === "" ? "" : Number(e.target.value),
                              }
                            : it
                        )
                      )
                    }
                  />

                  {/* Remove button */}
                  <Button
                    variant="ghost"
                    className="text-destructive"
                    type="button"
                    onClick={() =>
                      setReagentItems(items => items.filter((_, i) => i !== idx))
                    }
                  >
                    ×
                  </Button>
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              onClick={() => setReagentItems(items => [...items, { itemId: "", quantity: 1 }])}
              className="mt-2"
            >
              {selectedDept === "Radiology"
                  ? "+ Add Supply Item"
                  : "+ Add Chemical/Reagent"}
            </Button>
          </CardContent>
        </Card>


            <DialogFooter>
              <Button type="submit">{editingTest ? "Update Test" : "Add Test"}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

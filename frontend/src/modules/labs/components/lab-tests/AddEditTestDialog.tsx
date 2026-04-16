import React, { useEffect, useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Combobox } from "@/components/ui/combobox";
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
import { Plus, Trash2 } from "lucide-react";
import Autocomplete from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";
import { parameterSchema } from "@/modules/labs/schemas/parameterSchema";
import ReferenceRangeEditor from "@labs/components/lab-tests/ReferenceRangeEditor";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { useLabProfile } from "@/hooks/useLabProfile";
import { useLabFormat } from "@/hooks/useLabFormat";
import RichTextEditor from "@/components/RichTextEditor";
import QuillContentView from "@/components/RichTextEditor/QuillContentView";
import { Label } from "@radix-ui/react-label";
import { AntibioticPanelEditor } from "./AntibioticPanelEditor";
import { AntibioticItem, CultureProtocolDefaults } from './culture.types';
import { ANTIBIOTIC_PANELS } from './culture.constants';
import { InventoryItem } from "@/modules/inventory/components/InventoryTable";


const testSchema = z.object({
  testType: z.string().min(1, "Test type is required"),
  testCategory: z.string().min(1, "Test category is required"),
  testName: z.string().min(1, "Test name is required"),
  price: z.number().gt(0, "Price must be greater than 0"),
  timeRequired: z.string().min(1, "Time required is required"),
  instructions: z.string().optional(),
  isActive: z.boolean(),
  isCultureTest: z.boolean().optional(),
  // Dynamic antibiotic panel with categories
  antibioticPanel: z.array(z.object({
    id: z.string(),
    name: z.string(),
    category: z.string(),
    brandName: z.string().optional(),
    route: z.string().optional(),
  })).default([]),

  // Culture defaults
  protocolDefaults: z.object({
    conditions: z.string().optional(),
    incubationTemp: z.number().optional(),
    incubationHours: z.number().optional(),
    media: z.string().optional(),
  }).optional(),
  specimenTypes: z.array(z.string()).default([]),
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
    "Cardiology",
    "Endocrinology",
    "Immunohematology",
    "Diabetology",
    "Nutrition",
    "Toxicology",
    "Therapeutic Drug Monitoring",
    "Urinalysis",
    "Blood Banking",
    "Virology",
    "Oncology",
    "Gynecology",
    "Hormone Assay"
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
    "ECG",
  ],
};

const testNameMap: Record<string, Record<string, string[]>> = {
  Pathology: {
    Hematology: ["CBC", "ESR", "Platelet Count", "Coagulation Profile", "Iron Studies Panel"],
    Biochemistry: ["Blood Sugar", "Lipid Profile", "Liver Function Test", "Kidney Function Test", "Electrolytes Panel"],
    Serology: ["CRP", "Widal", "Typhidot", "Hepatitis Serology", "HIV Screening"],
    Microbiology: ["AFB Culture", "Gram Stain", "Culture & Sensitivity", "TB Workup", "Stool Routine Examination"],
    Cytology: ["FNAC", "Pap Smear", "Body Fluid Analysis"],
    Immunology: ["ANA", "RF", "ASO", "Inflammatory Markers", "Thyroid Autoimmunity"],
    "Molecular Biology": ["PCR Hep B", "PCR COVID", "GeneXpert TB", "PCR HCV", "HBV DNA Quantitative PCR"],
    Histopathology: ["Tissue Biopsy", "Skin Punch"],
    Cardiology: ["Cardiac Markers", "Cardiac Enzymes Panel", "Troponin I", "BNP"],
    Endocrinology: ["Thyroid Profile", "Endocrine Panel", "Prolactin", "Testosterone", "Progesterone"],
    Diabetology: ["Hemoglobin A1c (HbA1c)", "HOMA-IR", "Blood Sugar (Fasting/Random/PP)"],
    Nutrition: ["Vitamin D (25-Hydroxy)", "Vitamin B12", "Iron Studies Panel"],
    Toxicology: ["Toxicology Screen", "Serum Lithium"],
    "Therapeutic Drug Monitoring": ["Digoxin Level", "Lithium Level"],
    Urinalysis: ["Urine Complete Examination (R/E)", "Urine Ketones"],
    "Blood Banking": ["Blood Grouping & RH Typing"],
    Virology: ["Dengue Panel", "COVID-19 Antibody"],
    Oncology: ["Tumor Markers Panel", "AFP", "CEA", "CA-125"],
    Gynecology: ["Pregnancy Test (Beta-HCG)"],
    "Hormone Assay": ["LH", "FSH", "Prolactin", "Testosterone"]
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
    ECG: ["ECG"],
  },
};

const SPECIMEN_TYPES = [
  "Mid-Stream Urine (MSU)",
  "Blood Culture",
  "Wound Swab",
  "Sputum",
  "CSF (Cerebrospinal Fluid)",
  "Throat Swab",
  "Pus Swab",
  "Vaginal Swab",
  "Pleural Fluid",
  "Stool",
  "Nail Scraping",
  "Eye Swab",
  "HVS (High Vaginal Swab)",
  "Ear Swab",
  "Nasal Swab",
];
function buildInventoryPayload(
  items: Array<{ itemId: string; quantity: number; phase?: string }>,
  inventoryList: InventoryItem[],
  defaultPhase: string
) {
  return items.map((item) => {
    const meta = inventoryList.find(ii => ii._id === item.itemId);
    const type = String(meta?.type || "").toLowerCase();

    // normalize to base-units your backend expects:
    // - reagents → ml
    // - kits     → tests
    // - others   → keep inventory unit (pcs/vial/tube/etc)
    let unit = String(meta?.unit || "pieces").toLowerCase();
    if (type.includes("kit")) unit = "tests";
    else if (type.includes("reagent")) unit = "ml";

    return {
      itemId: item.itemId,
      quantity: Number(item.quantity || 0),
      unit,
      phase: item.phase || defaultPhase,
    };
  });
}

export function AddEditTestDialog({
  open, onOpenChange, fetchTests, editingTest, parameters, setParameters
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
      isCultureTest: false,
      antibioticPanel: [],
      protocolDefaults: {
        conditions: "Aerobic",
        incubationTemp: 37,
        incubationHours: 48,
        media: "",
      },
      specimenTypes: [],
    },
  });

  const { lab } = useLabProfile();
  const departments = lab?.departments || [];
  const { inventoryEnabled = false } = useLabFormat();
  const [aliases, setAliases] = useState<string[]>([]);
  const [aliasSuggestions, setAliasSuggestions] = useState<string[]>([]);
  const selectedDept = form.watch("testType");
  const selectedCategory = form.watch("testCategory");
  const [testNameSuggestions, setTestNameSuggestions] = useState<string[]>([]);
  const [paramErrors, setParamErrors] = useState<{ [key: number]: any }>({});
  const [inventoryList, setInventoryList] = useState<InventoryItem[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [sampleItems, setSampleItems] = useState<{ itemId: string, quantity: number, phase?: string }[]>([]);
  const [reagentItems, setReagentItems] = useState<{ itemId: string, quantity: number, phase?: string }[]>([]);
  const [sampleSearchQuery, setSampleSearchQuery] = useState("");
  const [hasClinicalInterpretation, setHasClinicalInterpretation] = useState(false);
  const [clinicalInterpretationHtml, setClinicalInterpretationHtml] = useState("");
  const [showGraph, setShowGraph] = useState(false);
  const isCultureTest = form.watch("isCultureTest");
  const antibioticPanel = form.watch("antibioticPanel");
  const protocolDefaults = form.watch("protocolDefaults");
  const specimenTypes = form.watch("specimenTypes");

  const isMicrobiology = selectedCategory?.toLowerCase() === "microbiology";

  // --- Inventory Filtering ---
  const sampleOptions = useMemo(
    () => inventoryList.filter(i => i?.type === "Sample Item"),
    [inventoryList]
  );
  const reagentOptions = useMemo(
    () => inventoryList.filter(i =>
      (selectedDept === "Pathology" && i?.type !== "Sample Item") ||
      (selectedDept === "Radiology" && i?.type === "Radiology Supply")
    ),
    [inventoryList, selectedDept]
  );
  const filteredSampleOptions = useMemo(
    () => sampleOptions.filter(opt => opt.name.toLowerCase().includes(sampleSearchQuery.toLowerCase())),
    [sampleOptions, sampleSearchQuery]
  );

  const allowedFields = [
    "name", "unit", "normalRange", "valueType", "group",
    "min", "max", "maleMin", "maleMax", "femaleMin", "femaleMax", "options",
  ] as const;

  const allowedValueTypes = [
    "number", "text", "boolean", "qualitative", "titer", "grading", "categorical",
  ] as const;

  interface CleanParam {
    name?: string; unit?: string; normalRange?: string; valueType?: string; group?: string;
    min?: string | number; max?: string | number;
    maleMin?: string | number; maleMax?: string | number;
    femaleMin?: string | number; femaleMax?: string | number;
    options?: string[];
  }

  const sanitizeParameters = (params: any[]): CleanParam[] =>
    params.map((param) => {
      const clean: CleanParam = {};
      allowedFields.forEach((key) => {
        if (param[key] !== undefined) (clean as any)[key] = param[key];
      });
      if (clean.valueType !== undefined) {
        clean.valueType = String(clean.valueType).toLowerCase();
        if (!(allowedValueTypes as readonly string[]).includes(clean.valueType)) {
          clean.valueType = "text";
        }
      } else {
        clean.valueType = "text";
      }
      return clean;
    });



  useEffect(() => {
    if (selectedDept && selectedCategory) {
      setTestNameSuggestions(testNameMap[selectedDept]?.[selectedCategory] || []);
    } else {
      setTestNameSuggestions([]);
    }
  }, [selectedDept, selectedCategory]);

  useEffect(() => {
    if (!open) return;
    setInventoryLoading(true);
    apiClient.get("/inventory")
      .then(res => setInventoryList(res.data || []))
      .catch(() => setInventoryList([]))
      .finally(() => setInventoryLoading(false));
  }, [open]);
  useEffect(() => {
    if (
      editingTest &&
      selectedDept &&
      editingTest.testCategory &&
      (categoryMap[selectedDept] || []).includes(editingTest.testCategory)
    ) {
      form.setValue("testCategory", editingTest.testCategory);
    }
  }, [editingTest, selectedDept, form, categoryMap]);


  useEffect(() => {
    if (!open) return;

    if (editingTest) {
      // ---- Reset form ----
      form.reset({
        testType: editingTest.testType || "",
        testCategory: editingTest.testCategory || "",
        testName: editingTest.testName || "",
        price: editingTest.price || 0,
        timeRequired: editingTest.timeRequired || "",
        instructions: editingTest.instructions || "",
        isActive: editingTest.isActive ?? true,
      });
      setShowGraph(editingTest.showGraph ?? false);
      form.setValue("isCultureTest", editingTest.isCultureTest ?? false);
      form.setValue("antibioticPanel",
        (editingTest.antibioticPanel || []).map((ab: any) => ({
          ...ab,
          id: crypto.randomUUID(),
        }))
      );
      form.setValue("protocolDefaults", editingTest.protocolDefaults || {
        conditions: "Aerobic",
        incubationTemp: 37,
        incubationHours: 48,
        media: "",
      });
      form.setValue("specimenTypes", editingTest.specimenTypes || []);

      // ---- Clinical Interpretation ----
      const html = editingTest.clinicalInterpretationHtml?.trim();
      const flagOn = editingTest.hasClinicalInterpretation ?? (!!html && html !== "<p><br></p>");
      setHasClinicalInterpretation(flagOn);
      setClinicalInterpretationHtml(html || "");

      // ---- Aliases ----
      setAliases(
        Array.from(
          new Set([
            ...(editingTest.shortNames || []),
            ...(editingTest.aliases || []),
          ])
        )
      );

      // ---- Parameters ----
      const processedParameters = (editingTest.parameters || []).map(
        ({ _id, property_id, ...rest }) => ({
          ...rest,
          min: rest.min || "",
          max: rest.max || "",
          maleMin: rest.maleMin || "",
          maleMax: rest.maleMax || "",
          femaleMin: rest.femaleMin || "",
          femaleMax: rest.femaleMax || "",
          options: rest.options || [],
        })
      );
      setParameters(processedParameters);

      // ---- Inventory ----
      if (inventoryEnabled && inventoryList.length > 0) {
        const inv = editingTest.requiredInventory || [];

        setSampleItems(
          inv
            .filter(i => inventoryList.find(ii => ii._id === i.itemId)?.type === "Sample Item")
            .map(item => {
              const info = inventoryList.find(ii => ii._id === item.itemId) || {};
              return {
                itemId: item.itemId,
                quantity: item.quantity,
                unit: item.unit || info.unit || "pieces",
                phase: item.phase || "sample-collection",
              };
            })
        );

        setReagentItems(
          inv
            .filter(i => inventoryList.find(ii => ii._id === i.itemId)?.type !== "Sample Item")
            .map(item => {
              const info = inventoryList.find(ii => ii._id === item.itemId) || {};
              return {
                itemId: item.itemId,
                quantity: item.quantity,
                unit: item.unit || info.unit || "pieces",
                phase: item.phase || "test-perform",
              };
            })
        );
      }
    } else {
      // ---- Add mode reset ----
      form.reset();
      setShowGraph(false);
      setHasClinicalInterpretation(false);
      setClinicalInterpretationHtml("");
      setAliases([]);
      setParameters([]);
      setSampleItems([]);
      setReagentItems([]);
    }
  }, [editingTest, inventoryList, open, form]);



  // -- Alias Suggestions --
  const fetchAliasSuggestions = async (input: string) => {
    if (!input) return;
    try {
      const [labRes, globalRes] = await Promise.all([
        apiClient.get(`/lab-tests/aliases?search=${input}`),
        apiClient.get(`/global-tests/suggest-aliases?search=${input}`),
      ]);
      setAliasSuggestions([...new Set([...(labRes.data || []), ...(globalRes.data || [])])]);
    } catch {
      setAliasSuggestions([]);
    }
  };

  // --- Parameters validation (use your schema) ---
  const validateParameters = (params: any[]) => {
    const errors: { [key: number]: string[] } = {};

    params.forEach((param, index) => {
      const paramErrors: string[] = [];

      if (!param.name?.trim()) {
        paramErrors.push("Parameter name is required");
      }

      if (!param.unit?.trim()) {
        paramErrors.push("Unit is required");
      }

      // number type
      if (param.valueType === "number") {
        if (!param.min && !param.max && !param.normalRange) {
          paramErrors.push("Numeric parameters require range values");
        }
      }

      // qualitative/categorical
      if (
        ["qualitative", "categorical"].includes(param.valueType) &&
        (!param.options || param.options.length === 0) &&
        !param.normalRange
      ) {
        paramErrors.push("Qualitative parameters require options or a normal range");
      }

      // boolean
      if (param.valueType === "boolean" && !param.normalRange) {
        paramErrors.push("Boolean parameters require a normal value");
      }

      if (paramErrors.length > 0) {
        errors[index] = paramErrors;
      }
    });

    return errors;
  };


  // --- STRIP _id from requiredInventory array (for DTO validation) ---
  const stripIds = (array: any[] = []) =>
    array.map(({ _id, ...rest }) => rest);
  const cleanParameters = sanitizeParameters(stripIds(parameters));


  const handleSubmit = async (values: TestFormValues) => {
    const hasInvalid = (arr: any[]) => arr.some(item => !item.itemId || item.quantity < 1);
    if (hasInvalid(sampleItems) || hasInvalid(reagentItems)) {
      toast({ title: "Please select valid sample/reagent items and quantity.", variant: "destructive" });
      return;
    }
    const paramErrors = validateParameters(parameters);
    setParamErrors(paramErrors);
    if (Object.keys(paramErrors).length > 0) {
      toast({ title: "Validation failed", description: "Please fix the highlighted reference range errors.", variant: "destructive" });
      return;
    }

    const samplePayload = buildInventoryPayload(sampleItems, inventoryList, "sample-collection");
    const reagentPayload = buildInventoryPayload(reagentItems, inventoryList, "test-perform");

    if (isCultureTest && antibioticPanel.length === 0) {
      toast({
        title: "Validation failed",
        description: "Antibiotic panel is required for culture tests.",
        variant: "destructive"
      });
      return;
    }

    // ---- Prepare payload with DTO cleanliness ----
    const { _id: _pdId, ...cleanProtocolDefaults } = protocolDefaults ?? {};
    const payload = {
      ...values,
      testCategory: values.testCategory,
      price: Number(values.price),
      //parameters: stripIds(parameters),
      parameters: cleanParameters,
      aliases,
      requiredInventory: [...samplePayload, ...reagentPayload],
      showGraph,
      hasClinicalInterpretation,
      clinicalInterpretationHtml: clinicalInterpretationHtml || "",
      isCultureTest,
      antibioticPanel: antibioticPanel.map(({ id, ...rest }) => rest),
      protocolDefaults: cleanProtocolDefaults,
      specimenTypes,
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
    <Dialog open={open} onOpenChange={isOpen => {
      onOpenChange(isOpen);
      if (!isOpen) {
        form.reset({
          testType: "",
          testCategory: "",
          testName: "",
          price: 0,
          timeRequired: "",
          instructions: "",
          isActive: true,
          isCultureTest: false,
          antibioticPanel: [],
          protocolDefaults: {
            conditions: "Aerobic",
            incubationTemp: 37,
            incubationHours: 48,
            media: "",
          },
          specimenTypes: [],
        });
        setAliases([]);
        setParameters([]);
        setSampleItems([]);
        setReagentItems([]);
        setShowGraph(false);
        setHasClinicalInterpretation(false);
        setClinicalInterpretationHtml("");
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
            {/* Department and Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="testType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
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
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {(categoryMap[selectedDept] || []).map(cat =>
                          <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            {/* Test Name, Aliases */}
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
                          {testNameSuggestions.map(name => (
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
                <div className="border border-gray-300 dark:border-gray-600 rounded-md text-black dark:text-white">                  <Autocomplete
                  multiple
                  freeSolo
                  filterSelectedOptions
                  options={aliasSuggestions}
                  value={aliases}
                  onInputChange={(_, value) => fetchAliasSuggestions(value)}
                  onChange={(_, value) => setAliases(value as string[])}
                  renderInput={params => (
                    <TextField {...params} placeholder="Add or select aliases" variant="outlined"
                    />
                  )}
                />
                </div>
              </FormItem>
            </div>
            {/* Price and Time */}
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
                        onChange={e => {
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
            {/* Instructions */}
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
            {/* Status */}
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
            {/* Reference Ranges */}
            {selectedDept && selectedDept !== "Radiology" && (

              <>

                {/* UI — after isActive Switch: */}
                {isMicrobiology && (
                  <Card>
                    <CardHeader><CardTitle>Culture & Sensitivity Settings</CardTitle></CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between mb-4">
                        <Label>This is a Culture Test (C&S)</Label>
                        <Switch
                          checked={!!isCultureTest}
                          onCheckedChange={(checked) => {
                            form.setValue("isCultureTest", checked);
                            if (!checked) form.setValue("antibioticPanel", []);
                          }}
                          className="data-[state=unchecked]:!bg-gray-600 
               dark:data-[state=unchecked]:!bg-gray-700"
                        />
                      </div>

                      {form.watch("isCultureTest") && (
                        <>
                          <AntibioticPanelEditor
                            panel={form.watch("antibioticPanel") || []}
                            onChange={(val) => form.setValue("antibioticPanel", val)}
                            defaultPanels={ANTIBIOTIC_PANELS}
                          />

                          {/* Culture Defaults */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t mt-4">
                            <div className="space-y-1">
                              <Label>Default Conditions</Label>
                              <Select
                                value={protocolDefaults?.conditions || "Aerobic"}
                                onValueChange={(val) => form.setValue("protocolDefaults.conditions", val)}
                              >
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Aerobic">Aerobic</SelectItem>
                                  <SelectItem value="Anaerobic">Anaerobic</SelectItem>
                                  <SelectItem value="Aerobic & Anaerobic">Both</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="space-y-1">
                              <Label>Incubation Temp (°C)</Label>
                              <Input
                                type="number"
                                value={form.watch("protocolDefaults.incubationTemp")}
                                onChange={(e) => form.setValue("protocolDefaults.incubationTemp", Number(e.target.value))}
                                placeholder="37"
                              />
                            </div>

                            <div className="space-y-1">
                              <Label>Incubation Hours</Label>
                              <Select
                                value={String(form.watch("protocolDefaults.incubationHours"))}
                                onValueChange={(v) => form.setValue("protocolDefaults.incubationHours", Number(v))}
                              >
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  {[24, 48, 72, 96, 168].map(h => (
                                    <SelectItem key={h} value={String(h)}>{h} hrs</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="space-y-1">
                              <Label>Media Used</Label>
                              <Input
                                value={form.watch("protocolDefaults.media")}
                                onChange={(e) => form.setValue("protocolDefaults.media", e.target.value)}
                                placeholder="CLED, Blood Agar..."
                              />
                            </div>
                          </div>

                          {/* Specimen Types */}
                          <div className="space-y-2">
                            <Label>Specimen Types</Label>

                            {specimenTypes?.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {specimenTypes.map((s) => (
                                  <span
                                    key={s}
                                    className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium"
                                  >
                                    {s}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        form.setValue(
                                          "specimenTypes",
                                          specimenTypes.filter((x) => x !== s)
                                        )
                                      }
                                      className="text-blue-500 hover:text-red-600 font-bold ml-0.5"
                                    >
                                      ×
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}

                            <Input
                              list="specimen-suggestions"
                              placeholder="Type and press Enter to add"
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  const input = e.currentTarget;
                                  const value = input.value.trim();

                                  if (value && !specimenTypes?.includes(value)) {
                                    form.setValue("specimenTypes", [...(specimenTypes || []), value]);
                                    input.value = "";
                                  }
                                }
                              }}
                            />

                            <datalist id="specimen-suggestions">
                              {SPECIMEN_TYPES
                                .filter((s) => !specimenTypes?.includes(s))
                                .map((s) => (
                                  <option key={s} value={s} />
                                ))}
                            </datalist>
                          </div>
                        </>
                      )}
                    </CardContent>
                  </Card>
                )}
                {/* Parametrs & Ranges */}
                {!isCultureTest && (
                  <Card>
                    <CardHeader><CardTitle>Reference Ranges</CardTitle></CardHeader>
                    <CardContent>
                      <ReferenceRangeEditor
                        parameters={parameters}
                        onChange={setParameters}
                        testCategory={selectedCategory}
                        errors={paramErrors}
                      />
                    </CardContent>
                  </Card>
                )}

              </>
            )}
            {/* Sample Collection Items */}
            {selectedDept === "Pathology" && inventoryEnabled && (
              <Card className="mb-4">
                <CardHeader>
                  <CardTitle>Sample Collection Items</CardTitle>
                  {inventoryLoading && (
                    <div className="text-sm text-muted-foreground">Loading inventory...</div>
                  )}
                </CardHeader>
                <CardContent>
                  {sampleItems.length === 0 && (
                    <div className="text-sm text-muted-foreground mb-2">
                      No sample items added yet
                    </div>
                  )}
                  {sampleItems.map((item, idx) => {
                    const info = sampleOptions.find(x => x._id === item.itemId) || {};
                    return (
                      <div key={idx} className="flex gap-2 items-center mb-2">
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
                          <SelectContent className="max-h-60 overflow-y-auto">
                            <div className="px-3 py-2 border-b">
                              <Input
                                placeholder="Search sample items..."
                                className="pl-2"
                                value={sampleSearchQuery}
                                onChange={e => setSampleSearchQuery(e.target.value)}
                                autoFocus
                              />
                            </div>
                            {filteredSampleOptions.map(opt => (
                              <SelectItem key={opt._id} value={opt._id}>{opt.name}</SelectItem>
                            ))}
                            {filteredSampleOptions.length === 0 && (
                              <div className="py-3 text-center text-sm text-muted-foreground">
                                No items found
                              </div>
                            )}
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          className="w-24"
                          min={1}
                          value={item.quantity}
                          onChange={e => {
                            const val = Number(e.target.value);
                            if (!isNaN(val)) {
                              setSampleItems(items =>
                                items.map((it, i) =>
                                  i === idx ? { ...it, quantity: val } : it
                                )
                              );
                            }
                          }}
                        />
                        <span>
                          {info.unit || ""}
                          {info.unit && info.size ? " / " : ""}
                          {info.size || ""}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSampleItems(items => items.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    );
                  })}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSampleItems(items => [...items, { itemId: "", quantity: 1, phase: "sample-collection" }])}
                    className="mt-2"
                    disabled={inventoryLoading || sampleOptions.length === 0}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Sample Item
                  </Button>
                </CardContent>
              </Card>
            )}
            {/* Chemical / Reagent Usage Section */}
            {inventoryEnabled && (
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
                    const info = reagentOptions.find(x => x._id === item.itemId) || {};
                    return (
                      <div key={idx} className="flex gap-2 items-center mb-2">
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
                          <SelectContent className="max-h-60 overflow-y-auto">
                            {reagentOptions.map(opt => (
                              <SelectItem key={opt._id} value={opt._id}>{opt.name}</SelectItem>
                            ))}
                            {reagentOptions.length === 0 && (
                              <div className="py-3 text-center text-sm text-muted-foreground">
                                No items found
                              </div>
                            )}
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          className="w-24"
                          min={0.01}
                          step="any"
                          value={item.quantity || ""}
                          onChange={e =>
                            setReagentItems(items =>
                              items.map((it, i) =>
                                i === idx ? { ...it, quantity: Number(e.target.value) } : it
                              )
                            )
                          }
                        />
                        <span>
                          {info.unit || ""}
                          {info.unit && info.size ? " / " : ""}
                          {info.size || ""}
                        </span>
                        <Button
                          variant="ghost"
                          className="text-destructive"
                          type="button"
                          onClick={() => setReagentItems(items => items.filter((_, i) => i !== idx))}
                        >
                          ×
                        </Button>
                      </div>
                    );
                  })}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setReagentItems(items => [...items, { itemId: "", quantity: 1, phase: "test-perform" }])}
                    className="mt-2"
                  >
                    {selectedDept === "Radiology"
                      ? "+ Add Supply Item"
                      : "+ Add Chemical/Reagent"}
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Display Graph */}
            <Card>
              <CardHeader>
                <CardTitle>Report Graph</CardTitle>
              </CardHeader>

              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Show graph on report</div>
                    <div className="text-xs text-muted-foreground">
                      System will automatically generate graph if applicable
                    </div>
                  </div>

                  <Switch
                    checked={showGraph}
                    onCheckedChange={setShowGraph}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Clinical Interpretation */}

            <Card>
              <CardHeader>
                <CardTitle>Clinical Interpretation</CardTitle>
              </CardHeader>

              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Add Clinical Interpretation</div>
                    <div className="text-xs text-muted-foreground">
                      Optional explanatory notes shown on patient report
                    </div>
                  </div>
                  <Switch
                    checked={hasClinicalInterpretation}
                    onCheckedChange={setHasClinicalInterpretation}
                  />
                </div>

                {hasClinicalInterpretation && (
                  <div className="border rounded-md bg-white">
                    <RichTextEditor
                      value={clinicalInterpretationHtml}
                      onChange={setClinicalInterpretationHtml}
                      placeholder="Paste or write clinical interpretation here..."
                    />
                  </div>
                )}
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

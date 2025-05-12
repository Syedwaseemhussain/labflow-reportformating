

import { useState, useEffect } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/components/ui/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Plus, Edit, Trash, FileText, Clock, Beaker, Check, X, AlertCircle } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { getCanonicalTestName } from "@/lib/utils/test-alias";
import { getLabId } from "@/lib/getLabId"; // ✅ import it

// Test interface
interface TestRange {
  id: string;
  parameterName: string;
  minValue: number | null;
  maxValue: number | null;
  unit: string;
}

interface Test {
  id: string;
  testName: string;
  testCategory: string;
  testType: string;
  department?: "Pathology" | "Radiology";
  price: number;
  timeRequired?: string;
  instructions?: string;
  isActive: boolean;
  ranges: TestRange[];
}

// Schema for test validation
const testFormSchema = z.object({
  testName: z.string().min(2, { message: "Test name must be at least 2 characters." }),
  testCategory: z.string().min(1, { message: "Test category is required." }),
  testType: z.string().min(1, { message: "Test type is required." }),
  price: z.coerce.number().min(0, { message: "Price must be a positive number." }),
  timeRequired: z.string().optional(),
  instructions: z.string().optional(),
  isActive: z.boolean().default(true),
});

type TestFormValues = z.infer<typeof testFormSchema> & { _id?: string };

const typeCategoryMap: Record<string, string[]> = {
  Pathology: ["Blood", "Urine", "Biopsy", "Stool", "Swab", "CSF", "Serology"],
  Radiology: ["Imaging", "Ultrasound", "X-Ray", "CT Scan", "MRI"],
};

const typeCategoryTestNamesMap: Record<string, Record<string, string[]>> = {
  Pathology: {
    Blood: ["CBC", "LFT", "Glucose", "Blood Urea", "Creatinine"],
    Urine: ["Urine Routine", "Urine Culture"],
    Biopsy: ["Liver Biopsy", "Skin Biopsy"],
    Stool: ["Stool Examination", "Occult Blood Test"],
    Swab: ["Throat Swab", "Wound Swab"],
    CSF: ["CSF Analysis"],
    Serology: ["HIV", "HCV", "HBsAg"],
  },
  Radiology: {
    Imaging: ["CT Scan", "PET Scan"],
    Ultrasound: ["Abdominal USG", "Pelvic USG"],
    "X-Ray": ["Chest X-Ray", "Spine X-Ray"],
    "CT Scan": ["CT Brain", "CT Chest"],
    MRI: ["Brain MRI", "Spine MRI"],
  },
};

export default function Test_Creation() {
  const [tests, setTests] = useState<Test[]>([]);
  const [ranges, setRanges] = useState<TestRange[]>([]);
  const [editData, setEditData] = useState<any>({});
  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string | null>(null);
  const [filterTestType, setFilterTestType] = useState<string>("all");
  const [filterTestCategory, setFilterTestCategory] = useState<string>("all");

  const { toast } = useToast();

  const form = useForm<TestFormValues>({
    resolver: zodResolver(testFormSchema),
    defaultValues: {
      testName: "",
      testCategory: "",
      testType: "",
      price: 0,
      timeRequired: "",
      instructions: "",
      isActive: true,
    },
  });

  const testType = form.watch("testType");
  const testCategory = form.watch("testCategory");
  const labId = getLabId();

  const categoryOptions = typeCategoryMap[testType] || [];
  const testNameOptions = typeCategoryTestNamesMap[testType]?.[testCategory] || [];
  // Reset ranges when test type changes
  useEffect(() => {
    if (testType !== "Pathology") {
      setRanges([]);
    }
  }, [testType]);

  const filteredTests = tests.filter((test) => {
    const matchesType = filterTestType === "all" || test.testType === filterTestType;
    const matchesCategory =
      filterTestCategory === "all" || test.testCategory === filterTestCategory;
    const matchesSearch = test.testName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch && matchesType && matchesCategory;
  });

  const fetchTests = async () => {
    try {
      const token = localStorage.getItem("labflow_token");
      const res = await axios.get("http://localhost:3000/tests", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const mappedTests = res.data.map((t: any) => ({
        id: t._id,
        testName: t.name,
        testCategory: t.category,
        testType: t.department || "", // add fallback if type is missing

        price: t.price,
        timeRequired: t.timeRequired,
        instructions: t.instructions,
        isActive: t.status === "active", // assuming you're saving "active"/"inactive"
        ranges: t.ranges || [],
      }));
      setTests(mappedTests.reverse());
    } catch (error: any) {
      toast({ title: "Error fetching tests", description: error.message, variant: "destructive" });
    }
  };

  useEffect(() => {
    fetchTests();
  }, []);

  const onSubmit = async (values: TestFormValues) => {
    const token = localStorage.getItem("labflow_token");
    const canonicalName = getCanonicalTestName(values.testName);

    const payload = {
      labId,
      name: values.testName, // ⬅ mapped
      canonicalName: getCanonicalTestName(values.testName),
      category: values.testCategory, // ⬅ mapped
      department: values.testType,
      type: values.testType,
      price: values.price,
      timeRequired: values.timeRequired,
      instructions: values.instructions,
      isActive: values.isActive,
      ranges: values.testType === "Pathology" ? ranges : [],
    };
    console.log("🧾 Submitting test payload:", payload);

    try {
      if (editingTestId) {
        await axios.patch(`http://localhost:3000/tests/${editingTestId}`, payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast({ title: "Test updated successfully" });
      } else {
        await axios.post("http://localhost:3000/tests", payload, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast({ title: "Test added successfully" });
      }

      form.reset();
      setRanges([]);
      setEditingTestId(null);
      setIsFormOpen(false);
      fetchTests();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.message || error.message,
        variant: "destructive",
      });
    }
  };

  const handleEditClick = (test: any) => {
    setEditingTestId(test.id);
    setEditData(test);
  };

  const handleSave = async () => {
    try {
      const token = localStorage.getItem("labflow_token");

      const payload = {
        name: editData.testName,
        category: editData.testCategory,
        price: editData.price,
        timeRequired: editData.timeRequired,
        type: editData.testType,
        isActive: editData.isActive ? "active" : "inactive",
      };

      await axios.patch(`http://localhost:3000/tests/${editingTestId}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setEditingTestId(null);
      fetchTests();
    } catch (err) {
      console.error("Update failed", err);
    }
  };

  const handleDelete = (id: string) => {
    toast({
      title: "Are you sure?",
      description: "This action will permanently delete the test.",
      action: (
        <div className="flex gap-2">
          <Button
            variant="destructive"
            size="sm"
            onClick={async () => {
              try {
                const token = localStorage.getItem("labflow_token");
                console.log("Attempting to delete test ID:", id);
                await axios.delete(`http://localhost:3000/tests/${id}`, {
                  headers: { Authorization: `Bearer ${token}` },
                });
                toast({ title: "Test deleted successfully." });
                fetchTests();
              } catch (err: any) {
                toast({
                  title: "Failed to delete test",
                  description: err.message,
                  variant: "destructive",
                });
              }
            }}
          >
            Yes
          </Button>
          <Button variant="outline" size="sm" onClick={() => toast.dismiss()}>
            Cancel
          </Button>
        </div>
      ),
    });
  };

  const addRange = () => {
    const newRange: TestRange = {
      id: crypto.randomUUID(),
      parameterName: "",
      minValue: null,
      maxValue: null,
      unit: "",
    };
    setRanges([...ranges, newRange]);
  };

  const updateRange = (id: string, field: keyof TestRange, value: string | number | null) => {
    setRanges(ranges.map((range) => (range.id === id ? { ...range, [field]: value } : range)));
  };

  const removeRange = (id: string) => {
    setRanges(ranges.filter((range) => range.id !== id));
  };

  const openAddForm = () => {
    form.reset({
      testName: "",
      testCategory: "",
      testType: "",
      price: 0,
      timeRequired: "",
      instructions: "",
      isActive: true,
    });
    setRanges([]);
    setEditingTestId(null);
    setIsFormOpen(true);
  };

  const typeOptions = ["Pathology", "Radiology"];

  return (
    <div className="animate-fade-in p-6 bg-background text-foreground">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h1 className="font-bold text-3xl text-primary">Test Management</h1>

        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="flex gap-2 w-full md:w-auto">
            <Input
              placeholder="Search tests..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full md:w-64"
            />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="px-2 md:px-3">
                  <FileText className="h-4 w-4 mr-1 md:mr-2" />
                  <span className="hidden md:inline">Filter</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Filter Tests</DropdownMenuLabel>
                <DropdownMenuSeparator />

                <div className="p-2">
                  <h4 className="text-sm font-medium mb-1">Type</h4>
                  <Select
                    value={filterTestType}
                    onValueChange={(val) => {
                      setFilterTestType(val);
                      setFilterTestCategory("all"); // reset category on type change
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="All Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      {Object.keys(typeCategoryMap).map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {filterTestType && (
                    <div className="mt-2">
                      <h4 className="text-sm font-medium mb-1">Category</h4>
                      <Select
                        value={filterTestCategory}
                        onValueChange={(val) => setFilterTestCategory(val)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="All Categories" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Categories</SelectItem>
                          {(typeCategoryMap[filterTestType] || []).map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
              <Button onClick={openAddForm} className="bg-primary hover:bg-primary/90">
                <Plus className="mr-2 h-4 w-4" />
                Add New Test
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingTestId ? "Edit Test" : "Add New Test"}</DialogTitle>
                <DialogDescription>
                  {editingTestId
                    ? "Update the test details and reference ranges."
                    : "Create a new test with details and reference ranges."}
                </DialogDescription>
              </DialogHeader>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="testType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Test Type</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {Object.keys(typeCategoryMap).map((type) => (
                                <SelectItem key={type} value={type}>
                                  {type}
                                </SelectItem>
                              ))}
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
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                            disabled={!!editingTestId}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {categoryOptions.map((cat) => (
                                <SelectItem key={cat} value={cat}>
                                  {cat}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="testName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Test Name</FormLabel>
                          <FormControl>
                            <Input
                              list="testNameSuggestions"
                              placeholder="Enter or select test name"
                              {...field}
                            />
                          </FormControl>
                          <datalist id="testNameSuggestions">
                            {testNameOptions.map((name) => (
                              <option key={name} value={name} />
                            ))}
                          </datalist>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Price (PKR)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              placeholder="Enter test price"
                              value={field.value === 0 ? "" : field.value}
                              onChange={(e) =>
                                field.onChange(e.target.value === "" ? 0 : Number(e.target.value))
                              }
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
                            <Input
                              list="timeRequiredSuggestions"
                              placeholder="e.g., 1 day, 3 hours"
                              {...field}
                            />
                          </FormControl>
                          <datalist id="timeRequiredSuggestions">
                            {[
                              "1 hour",
                              "2 hours",
                              "4 hours",
                              "6 hours",
                              "8 hours",
                              "12 hours",
                              "24 hours",
                              "36 hours",
                              "2 days",
                              "3 days",
                              "1 week",
                            ].map((option) => (
                              <option key={option} value={option} />
                            ))}
                          </datalist>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between space-y-0 rounded-md border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>Status</FormLabel>
                            <FormDescription className="text-xs">
                              {field.value ? "Active" : "Inactive"}
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch checked={field.value} onCheckedChange={field.onChange} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="instructions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Instructions (Optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Special instructions for the test"
                            className="min-h-24"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {testType === "Pathology" && (
                    <Card>
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-center">
                          <CardTitle className="text-lg">Reference Ranges</CardTitle>
                          <Button type="button" variant="outline" size="sm" onClick={addRange}>
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            Add Range
                          </Button>
                        </div>
                        <CardDescription>
                          Define normal reference ranges for test parameters
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        {ranges.length === 0 ? (
                          <div className="text-center py-4 text-muted-foreground">
                            <Beaker className="mx-auto h-8 w-8 opacity-50 mb-2" />
                            <p>No ranges defined. Add your first range parameter.</p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {ranges.map((range, index) => (
                              <div
                                key={range.id}
                                className="grid grid-cols-12 gap-2 items-center p-3 border rounded-md"
                              >
                                <div className="col-span-12 sm:col-span-4">
                                  <FormLabel className="text-xs">Parameter</FormLabel>
                                  <Input
                                    value={range.parameterName}
                                    onChange={(e) =>
                                      updateRange(range.id, "parameterName", e.target.value)
                                    }
                                    placeholder="Parameter name"
                                    className="mt-1"
                                  />
                                </div>

                                <div className="col-span-5 sm:col-span-2">
                                  <FormLabel className="text-xs">Min</FormLabel>
                                  <Input
                                    type="number"
                                    value={range.minValue || ""}
                                    onChange={(e) =>
                                      updateRange(
                                        range.id,
                                        "minValue",
                                        e.target.value ? parseFloat(e.target.value) : null
                                      )
                                    }
                                    placeholder="Min"
                                    step="0.01"
                                    className="mt-1"
                                  />
                                </div>

                                <div className="col-span-5 sm:col-span-2">
                                  <FormLabel className="text-xs">Max</FormLabel>
                                  <Input
                                    type="number"
                                    value={range.maxValue || ""}
                                    onChange={(e) =>
                                      updateRange(
                                        range.id,
                                        "maxValue",
                                        e.target.value ? parseFloat(e.target.value) : null
                                      )
                                    }
                                    placeholder="Max"
                                    step="0.01"
                                    className="mt-1"
                                  />
                                </div>

                                <div className="col-span-10 sm:col-span-3">
                                  <FormLabel className="text-xs">Unit</FormLabel>
                                  <Input
                                    value={range.unit}
                                    onChange={(e) => updateRange(range.id, "unit", e.target.value)}
                                    placeholder="e.g., g/dL"
                                    className="mt-1"
                                  />
                                </div>

                                <div className="col-span-2 sm:col-span-1 flex items-end justify-end">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeRange(range.id)}
                                    className="h-9 w-9 mt-1"
                                  >
                                    <Trash className="h-4 w-4 text-destructive" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  <DialogFooter>
                    <Button type="submit" className="bg-primary hover:bg-primary/90">
                      {editingTestId ? "Update Test" : "Add Test"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {filteredTests.length === 0 ? (
        <Card className="border-dashed border-2 bg-card text-card-foreground">
          <CardContent className="flex flex-col items-center justify-center py-10">
            <AlertCircle className="h-10 w-10 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-1">No tests found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchQuery || filterCategory || filterType
                ? "Try adjusting your search or filters"
                : "Get started by adding your first test"}
            </p>
            <Button onClick={openAddForm} className="bg-primary hover:bg-primary/90">
              <Plus className="mr-2 h-4 w-4" />
              Add New Test
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-md border bg-card text-card-foreground">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Test Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Time Required</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTests.map((test) => (
                <TableRow key={test.id}>
                  <TableCell>
                    {editingTestId === test.id ? (
                      <Input
                        value={editData.testName || ""}
                        onChange={(e) => setEditData({ ...editData, testName: e.target.value })}
                      />
                    ) : (
                      test.testName
                    )}
                  </TableCell>
                  <TableCell>
                    {editingTestId === test.id ? (
                      <Select
                        value={editData.testCategory || ""}
                        onValueChange={(val) => setEditData({ ...editData, testCategory: val })}
                        disabled
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categoryOptions.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      test.testCategory
                    )}
                  </TableCell>
                  <TableCell>{test.department || test.testType}</TableCell>
                  <TableCell>
                    {editingTestId === test.id ? (
                      <Input
                        type="number"
                        value={editData.price || 0}
                        onChange={(e) =>
                          setEditData({ ...editData, price: parseFloat(e.target.value) })
                        }
                      />
                    ) : (
                      `PKR${test.price.toFixed(2)}`
                    )}
                  </TableCell>
                  <TableCell>
                    {editingTestId === test.id ? (
                      <Input
                        value={editData.timeRequired || ""}
                        onChange={(e) => setEditData({ ...editData, timeRequired: e.target.value })}
                      />
                    ) : (
                      test.timeRequired || "—"
                    )}
                  </TableCell>

                  <TableCell className="text-right">
                    {editingTestId === test.id ? (
                      <div className="flex justify-end space-x-1">
                        <Button variant="ghost" size="icon" onClick={handleSave}>
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setEditingTestId(null)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex justify-end space-x-1">
                        <Button variant="ghost" size="icon" onClick={() => handleEditClick(test)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(test.id)}>
                          <Trash className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

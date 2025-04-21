import { useState } from "react";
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
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Edit, Trash } from "lucide-react";

// Test interface definition
interface Test {
  id: number;
  testName: string;
  testCode: string;
  department: string;
  sampleType: string;
  price: number;
  minRange: number | null;
  maxRange: number | null;
  unit: string;
  description: string;
}

// Schema for test validation
const testFormSchema = z.object({
  testName: z.string().min(2, { message: "Test name must be at least 2 characters." }),
  testCode: z.string().min(2, { message: "Test code must be at least 2 characters." }),
  department: z.string().min(1, { message: "Please select a department." }),
  sampleType: z.string().min(1, { message: "Please select a sample type." }),
  price: z.coerce.number().min(0, { message: "Price must be a positive number." }),
  minRange: z.coerce.number().nullable(),
  maxRange: z.coerce.number().nullable(),
  unit: z.string(),
  description: z.string().optional(),
});

type TestFormValues = z.infer<typeof testFormSchema>;

// Sample test data
const initialTests: Test[] = [
  {
    id: 1,
    testName: "Blood Glucose",
    testCode: "GLU",
    department: "Biochemistry",
    sampleType: "Blood",
    price: 45.0,
    minRange: 70,
    maxRange: 110,
    unit: "mg/dL",
    description: "Measures the amount of glucose in blood",
  },
  {
    id: 2,
    testName: "Complete Blood Count",
    testCode: "CBC",
    department: "Hematology",
    sampleType: "Blood",
    price: 95.0,
    minRange: null,
    maxRange: null,
    unit: "Various",
    description: "Evaluates overall health and detects a wide range of disorders",
  },
  {
    id: 3,
    testName: "Thyroid Stimulating Hormone",
    testCode: "TSH",
    department: "Endocrinology",
    sampleType: "Blood",
    price: 120.0,
    minRange: 0.4,
    maxRange: 4.0,
    unit: "mIU/L",
    description: "Measures thyroid gland function",
  },
];

export default function TestManagement() {
  const [tests, setTests] = useState<Test[]>(initialTests);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingTestId, setEditingTestId] = useState<number | null>(null);
  const { toast } = useToast();

  const form = useForm<TestFormValues>({
    resolver: zodResolver(testFormSchema),
    defaultValues: {
      testName: "",
      testCode: "",
      department: "",
      sampleType: "",
      price: 0,
      minRange: 0,
      maxRange: 0,
      unit: "",
      description: "",
    },
  });

  const onSubmit = (values: TestFormValues) => {
    if (editingTestId) {
      // Update existing test
      setTests(
        tests.map((test) =>
          test.id === editingTestId
            ? {
                id: test.id,
                testName: values.testName,
                testCode: values.testCode,
                department: values.department,
                sampleType: values.sampleType,
                price: values.price,
                minRange: values.minRange,
                maxRange: values.maxRange,
                unit: values.unit,
                description: values.description || "",
              }
            : test
        )
      );
      toast({
        title: "Test updated",
        description: `${values.testName} has been updated successfully.`,
      });
    } else {
      // Add new test
      const newTest: Test = {
        id: tests.length > 0 ? Math.max(...tests.map((t) => t.id)) + 1 : 1,
        testName: values.testName,
        testCode: values.testCode,
        department: values.department,
        sampleType: values.sampleType,
        price: values.price,
        minRange: values.minRange,
        maxRange: values.maxRange,
        unit: values.unit,
        description: values.description || "",
      };
      setTests([...tests, newTest]);
      toast({
        title: "Test added",
        description: `${values.testName} has been added successfully.`,
      });
    }

    form.reset();
    setIsAddDialogOpen(false);
    setEditingTestId(null);
  };

  const handleEdit = (testId: number) => {
    const testToEdit = tests.find((test) => test.id === testId);
    if (testToEdit) {
      form.reset(testToEdit);
      setEditingTestId(testId);
      setIsAddDialogOpen(true);
    }
  };

  const handleDelete = (testId: number) => {
    const testToDelete = tests.find((test) => test.id === testId);
    setTests(tests.filter((test) => test.id !== testId));
    toast({
      title: "Test deleted",
      description: `${testToDelete?.testName} has been deleted.`,
    });
  };

  const openAddDialog = () => {
    form.reset({
      testName: "",
      testCode: "",
      department: "",
      sampleType: "",
      price: 0,
      minRange: 0,
      maxRange: 0,
      unit: "",
      description: "",
    });
    setEditingTestId(null);
    setIsAddDialogOpen(true);
  };

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-bold text-3xl">Test Management</h1>

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAddDialog}>
              <Plus className="mr-2 h-4 w-4" />
              Add New Test
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader>
              <DialogTitle>{editingTestId ? "Edit Test" : "Add New Test"}</DialogTitle>
              <DialogDescription>
                {editingTestId
                  ? "Update the test details and reference ranges."
                  : "Enter test details and reference ranges for the new test."}
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="testName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Test Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Blood Glucose" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="testCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Test Code</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., GLU" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="department"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Department</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select department" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Biochemistry">Biochemistry</SelectItem>
                            <SelectItem value="Hematology">Hematology</SelectItem>
                            <SelectItem value="Microbiology">Microbiology</SelectItem>
                            <SelectItem value="Pathology">Pathology</SelectItem>
                            <SelectItem value="Immunology">Immunology</SelectItem>
                            <SelectItem value="Endocrinology">Endocrinology</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="sampleType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sample Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select sample type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Blood">Blood</SelectItem>
                            <SelectItem value="Urine">Urine</SelectItem>
                            <SelectItem value="Stool">Stool</SelectItem>
                            <SelectItem value="Saliva">Saliva</SelectItem>
                            <SelectItem value="Tissue">Tissue</SelectItem>
                            <SelectItem value="Swab">Swab</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price ($)</FormLabel>
                        <FormControl>
                          <Input type="number" min="0" step="0.01" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="unit"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Unit</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., mg/dL" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="border p-4 rounded-md">
                  <h3 className="font-medium mb-3">Reference Range</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="minRange"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Minimum Value</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.01" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="maxRange"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Maximum Value</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.01" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Brief description of the test" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button type="submit">{editingTestId ? "Update Test" : "Add Test"}</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Test Name</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Sample Type</TableHead>
              <TableHead>Reference Range</TableHead>
              <TableHead>Price ($)</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tests.map((test) => (
              <TableRow key={test.id}>
                <TableCell className="font-medium">{test.testName}</TableCell>
                <TableCell>{test.testCode}</TableCell>
                <TableCell>{test.department}</TableCell>
                <TableCell>{test.sampleType}</TableCell>
                <TableCell>
                  {test.minRange !== null && test.maxRange !== null
                    ? `${test.minRange} - ${test.maxRange} ${test.unit}`
                    : "See detailed report"}
                </TableCell>
                <TableCell>${test.price.toFixed(2)}</TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(test.id)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => handleDelete(test.id)}>
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

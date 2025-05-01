import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Plus, Trash } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {apiClient} from "@/lib/api";
import ReferenceRangeEditor from "@/components/lab-tests/ReferenceRangeEditor";
import { useToast } from "@/components/ui/use-toast";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

// 🧠 Validation Schema
const testSchema = z.object({
  testType: z.string().min(1, "Test type is required"),
  testCategory: z.string().min(1, "Test category is required"),
  testName: z.string().min(1, "Test name is required"),
  price: z
    .number({ invalid_type_error: "Price must be a number" })
    .gt(0, "Price must be greater than 0"),
  timeRequired: z.string().min(1, "Time required is required"),
  instructions: z.string().optional(),
  isActive: z.boolean().default(true),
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


export function AddEditTestDialog({ open, onOpenChange, fetchTests, editingTest, parameters, setParameters }: AddEditTestDialogProps) {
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


  const [ranges, setRanges] = React.useState<any[]>([]);
  const { toast } = useToast();

  // ✅ Auto populate on edit
  useEffect(() => {
    if (editingTest) {
      form.reset({
        testType: editingTest.testType || editingTest.domain || "",
        testCategory: editingTest.testCategory || "",
        testName: editingTest.testName || "",
        price: editingTest.price || 0,
        timeRequired: editingTest.timeRequired || "",
        instructions: editingTest.instructions || "",
        isActive: editingTest.isActive ?? true,
      });

      if (editingTest.parameters && editingTest.parameters.length > 0) {
          setParameters(editingTest.parameters);
      }
    }
  }, [editingTest, form, setParameters]);



  const handleSubmit = async (values: any) => {
    const payload = {
      ...values,
      price: Number(values.price),
      parameters,
    };

    console.log("Submitting Test:", payload);

    try {
      if (editingTest?._id) {
        // Update mode
        await apiClient.patch(`/lab-tests/${editingTest._id}`, payload);
      } else {
        // Add new mode
        await apiClient.post(`/lab-tests`, payload);
      }



      // ✅ After successful save
      toast({
        title: "Test Saved Successfully!",
        description: "The test details have been saved.",
      });

      await fetchTests(); // ✅ Refresh the list
            // ✅ Close the dialog
      onOpenChange(false);

    } catch (error) {
      console.error(error);

      // ❌ On error
      toast({
        title: "Failed to Save Test!",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    }
  };




  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingTest ? "Edit Test" : "Add New Test"}</DialogTitle>
          <DialogDescription>
            {editingTest ? "Update the test details and ranges." : "Create a new test."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">

            {/* Test Type and Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Test Type */}
              <FormField
                control={form.control}
                name="testType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Test Type</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Test Category */}
              <FormField
                control={form.control}
                name="testCategory"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Test Category</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Test Name */}
            <FormField
              control={form.control}
              name="testName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Test Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Price and Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price (PKR)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Enter test price"
                        value={isNaN(field.value) ? "" : field.value}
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
                          <Input {...field} list="timeRequiredSuggestions" placeholder="e.g., 24 hours, 2 days" />
                        </FormControl>
                        <datalist id="timeRequiredSuggestions">
                          <option value="1 hour" />
                          <option value="2 hours" />
                          <option value="4 hours" />
                          <option value="6 hours" />
                          <option value="8 hours" />
                          <option value="12 hours" />
                          <option value="24 hours" />
                          <option value="36 hours" />
                          <option value="2 days" />
                          <option value="3 days" />
                          <option value="1 week" />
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
                    <Textarea {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Status Switch */}
            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between border p-3 rounded-md">
                  <div className="space-y-0.5">
                    <FormLabel>Status</FormLabel>
                    <div className="text-xs">{field.value ? "Active" : "Inactive"}</div>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

             {/* Reference Range UI (Dynamic & Editable) */}
                        <Card>
                          <CardHeader>
                            <CardTitle>Reference Ranges</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <ReferenceRangeEditor
                              parameters={parameters}
                              onChange={(updated) => setParameters(updated)}
                            />
                          </CardContent>
                        </Card>


            {/* Footer */}
            <DialogFooter>
              <Button type="submit">{editingTest ? "Update Test" : "Add Test"}</Button>
            </DialogFooter>

          </form>
        </Form>

      </DialogContent>
    </Dialog>
  );
}
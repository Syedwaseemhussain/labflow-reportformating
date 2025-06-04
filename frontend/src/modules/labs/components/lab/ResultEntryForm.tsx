import { useState } from "react";
import { Form, FormField, FormItem, FormLabel, FormControl, FormDescription, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { FileText, Save } from "lucide-react";
import { useForm } from "react-hook-form";

interface ResultEntryFormData {
  testValue: string;
  unit: string;
  referenceRange: string;
  interpretation: string;
  notes: string;
  testedBy: string;
  testDate: string;
}

export function ResultEntryForm({ testId }: { testId: string }) {
  const { toast } = useToast();
  const form = useForm<ResultEntryFormData>({
    defaultValues: {
      testValue: "",
      unit: "",
      referenceRange: "",
      interpretation: "",
      notes: "",
      testedBy: "",
      testDate: new Date().toISOString().split('T')[0]
    }
  });

  const onSubmit = (data: ResultEntryFormData) => {
    console.log("Submitting test result:", { testId, ...data });
    toast({
      title: "Result Saved",
      description: "Test result has been successfully saved.",
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="testValue"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Test Value*</FormLabel>
                <FormControl>
                  <Input required {...field} placeholder="Enter test value" />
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
                <FormLabel>Unit*</FormLabel>
                <FormControl>
                  <Input required {...field} placeholder="e.g., mg/dL" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="referenceRange"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reference Range</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="e.g., 70-100" />
                </FormControl>
                <FormDescription>Normal range for this test</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="testedBy"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tested By*</FormLabel>
                <FormControl>
                  <Input required {...field} placeholder="Enter technician name" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="testDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Test Date*</FormLabel>
                <FormControl>
                  <Input required type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="interpretation"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Result Interpretation</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Enter interpretation of test results"
                  className="min-h-[100px]"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Additional Notes</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Any additional notes or observations"
                  className="min-h-[100px]"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end space-x-4">
          <Button type="submit" className="w-full sm:w-auto">
            <Save className="mr-2 h-4 w-4" />
            Save Result
          </Button>
        </div>
      </form>
    </Form>
  );
}

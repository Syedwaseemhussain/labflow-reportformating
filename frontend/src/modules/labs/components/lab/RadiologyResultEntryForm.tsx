import { useForm } from "react-hook-form";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Save } from "lucide-react";

interface RadiologyResultFormData {
  studyTitle: string;
  findings: string;
  impression: string;
  reportedBy: string;
  reportDate: string;
}

export function RadiologyResultEntryForm({ testId, onSave }: { testId: string, onSave: (data: RadiologyResultFormData) => void }) {
  const { toast } = useToast();

  const form = useForm<RadiologyResultFormData>({
    defaultValues: {
      studyTitle: "",
      findings: "",
      impression: "",
      reportedBy: "",
      reportDate: new Date().toISOString().split('T')[0],
    },
  });

  const handleSubmit = (data: RadiologyResultFormData) => {
    console.log("Radiology Report Data:", data);
    onSave(data);  // Parent ko callback
    toast({
      title: "Radiology Report Saved",
      description: "The report has been saved successfully.",
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">

        {/* Study Title */}
        <FormField
          control={form.control}
          name="studyTitle"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Study Title*</FormLabel>
              <FormControl>
                <Input required {...field} placeholder="e.g., Chest X-Ray PA View" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Findings */}
        <FormField
          control={form.control}
          name="findings"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Findings*</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Write detailed findings..."
                  className="min-h-[180px]"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Impression */}
        <FormField
          control={form.control}
          name="impression"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Impression*</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Summarize impression..."
                  className="min-h-[100px]"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Reported By */}
          <FormField
            control={form.control}
            name="reportedBy"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Reported By*</FormLabel>
                <FormControl>
                  <Input required {...field} placeholder="Radiologist Name" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Report Date */}
          <FormField
            control={form.control}
            name="reportDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Report Date*</FormLabel>
                <FormControl>
                  <Input required type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button type="submit" className="w-full sm:w-auto">
            <Save className="mr-2 h-4 w-4" />
            Save Report
          </Button>
        </div>

      </form>
    </Form>
  );
}

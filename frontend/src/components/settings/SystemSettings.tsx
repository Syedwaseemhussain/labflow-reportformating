// src/components/settings/SystemSettings.tsx

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { apiClient } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectItem, SelectContent } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Form, FormItem, FormLabel, FormControl, FormMessage, FormField,
} from "@/components/ui/form";
import { useToast } from "@/components/ui/use-toast";
import { useTheme } from "@/contexts/ThemeContext";
import { useLabFormat } from "@/hooks/useLabFormat"; // 💡 You must export this from useLabFormat



// ✅ Inline Zod schema + type
const schema = z.object({
  currency: z.string(),
  dateFormat: z.string(),
  timeFormat: z.string(),
  language: z.string(),
  invoiceFooter: z.string().optional(),
  roundingPrecision: z.coerce.number().min(0),
  reportDecimalPlaces: z.coerce.number().min(0),
  timezone: z.string(),
  themePreference: z.enum(['light', 'dark', 'system']),
  operationalCategories: z.array(z.string()),
});

type FormValues = z.infer<typeof schema>;

export default function SystemSettings() {
  const { toast } = useToast();
  const { setTheme } = useTheme();
  const { refresh } = useLabFormat();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      currency: "PKR",
      dateFormat: "DD/MM/YYYY",
      timeFormat: "12hr",
      language: "en",
      invoiceFooter: "",
      roundingPrecision: 0,
      reportDecimalPlaces: 1,
      timezone: "Asia/Karachi",
      themePreference: 'system',
      operationalCategories: [],
      newCategory: "",

    },
  });

  useEffect(() => {
    apiClient.get("/settings").then((res) => form.reset(res.data));
  }, [form]);

  const onSubmit = async (data: FormValues) => {
    try {
      await apiClient.patch("/settings", data);
       refresh(); // ✅ triggers re-fetch & updates everywhere

      toast({ title: "Updated", description: "System settings saved." });
    } catch (err) {
      toast({ title: "Error", description: "Failed to save", variant: "destructive" });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">

          <div className="grid grid-cols-2 gap-4">
            <FormField name="currency" control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Currency</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="PKR">PKR</SelectItem>
                    <SelectItem value="USD">USD</SelectItem>
                    <SelectItem value="EUR">EUR</SelectItem>
                    <SelectItem value="SAR">SAR</SelectItem>
                  </SelectContent>
                </Select>
              </FormItem>
            )} />

            <FormField name="dateFormat" control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Date Format</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                    <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                    <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                    <SelectItem value="D-MMM-YYYY">6-May-2025</SelectItem>
                    <SelectItem value="MMM D, YYYY">May 6, 2025</SelectItem>
                  </SelectContent>
                </Select>
              </FormItem>
            )} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField name="timeFormat" control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Time Format</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                  <SelectContent>
                    <SelectItem value="12hr">12hr</SelectItem>
                    <SelectItem value="24hr">24hr</SelectItem>
                  </SelectContent>
                </Select>
              </FormItem>
            )} />

            <FormField name="language" control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Language</FormLabel>
                <FormControl><Input {...field} /></FormControl>
              </FormItem>
            )} />
          </div>

          <FormField name="themePreference" control={form.control} render={({ field }) => (
            <FormItem>
              <FormLabel>Theme Preference</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="system">System Default</SelectItem>
                </SelectContent>
              </Select>
            </FormItem>
          )} />



          <FormField name="timezone" control={form.control} render={({ field }) => (
            <FormItem>
              <FormLabel>Timezone</FormLabel>
              <FormControl><Input {...field} /></FormControl>
            </FormItem>
          )} />

          <FormField name="operationalCategories" control={form.control} render={({ field }) => (
  <FormItem>
    <FormLabel>Operational Categories</FormLabel>

    {/* Existing categories list */}
    <div className="space-y-2">
      {field.value.map((cat, index) => (
        <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
          <span>{cat}</span>
          <button
            type="button"
            className="text-red-500 text-sm"
            onClick={() => {
              const newCats = field.value.filter((_, i) => i !== index);
              field.onChange(newCats);
            }}
          >
            Remove
          </button>
        </div>
      ))}
    </div>

    {/* Add new category input */}
    <div className="flex gap-2 mt-2">
      <Input
        type="text"
        placeholder="New category"
        value={form.watch("newCategory") || ""}
        onChange={(e) => form.setValue("newCategory", e.target.value)}
      />
      <Button
        type="button"
        onClick={() => {
          const newCat = form.getValues("newCategory")?.trim();
          if (newCat && !field.value.includes(newCat)) {
            field.onChange([...field.value, newCat]);
            form.setValue("newCategory", ""); // clear input
          }
        }}
      >
        Add
      </Button>
    </div>

    <FormMessage />
  </FormItem>
)} />


          <div className="grid grid-cols-2 gap-4">
            <FormField name="roundingPrecision" control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Rounding Precision</FormLabel>
                <FormControl><Input type="number" {...field} /></FormControl>
              </FormItem>
            )} />

            <FormField name="reportDecimalPlaces" control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Decimal Places</FormLabel>
                <FormControl><Input type="number" {...field} /></FormControl>
              </FormItem>
            )} />
          </div>

          <FormField name="invoiceFooter" control={form.control} render={({ field }) => (
            <FormItem>
              <FormLabel>Invoice Footer</FormLabel>
              <FormControl><Textarea rows={3} {...field} /></FormControl>
            </FormItem>
          )} />

          <Button type="submit" className="w-full">Save Settings</Button>
        </form>
      </Form>
    </div>
  );
}

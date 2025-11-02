// src/components/settings/SystemSettings.tsx

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectItem, SelectContent } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Form, FormItem, FormLabel, FormControl, FormMessage, FormField,
} from "@/components/ui/form";
import { useToast } from "@/components/ui/use-toast";
import { useLabFormat } from "@/hooks/useLabFormat";
import { Package, TestTube, Loader2 } from "lucide-react";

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
  inventoryEnabled: z.boolean().default(false),
  sampleCollectionEnabled: z.boolean().default(false),
});

type FormValues = z.infer<typeof schema>;

type Props = {
  isOnboarding?: boolean;
  isSaving?: boolean;
  activeTab?: string;
  onContinue?: () => void;
};

export default function SystemSettings({ isOnboarding = false, isSaving = false, activeTab, onContinue }: Props) {
  const { toast } = useToast();
  const { refresh } = useLabFormat();
  const [isAutoSaving, setIsAutoSaving] = useState(false);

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
      inventoryEnabled: false,
      sampleCollectionEnabled: false,
    },
  });

  useEffect(() => {
    apiClient.get("/settings").then((res) => {
      const safeDefaults: FormValues = {
        currency: "PKR",
        dateFormat: "DD/MM/YYYY",
        timeFormat: "12hr",
        language: "en",
        invoiceFooter: "",
        roundingPrecision: 0,
        reportDecimalPlaces: 1,
        timezone: "Asia/Karachi",
        inventoryEnabled: false,
        sampleCollectionEnabled: false,
        ...res.data,
      };
      form.reset(safeDefaults);
    })
      .catch((err) => {
        console.error("❌ Failed to fetch settings:", err);
        toast({
          title: "Error",
          description: "Failed to load system settings. Please re-login or try again.",
          variant: "destructive",
        });
      });
  }, [form, toast]);

  // Real-time switch change handler
  const handleSwitchChange = async (fieldName: keyof FormValues, value: boolean) => {
    setIsAutoSaving(true);

    try {
      // Update form state immediately for better UX
      form.setValue(fieldName, value, { shouldDirty: true });

      // Save to backend
      await apiClient.patch("/settings", { [fieldName]: value });
      await refresh(); // settings refresh kar dega

      toast({
        title: "Updated",
        description: `${fieldName === 'inventoryEnabled' ? 'Inventory' : 'Sample Collection'} ${value ? 'enabled' : 'disabled'}`,
      });

    } catch (err) {
      console.error("❌ Switch update failed:", err);
      // Revert on error
      form.setValue(fieldName, !value);
      toast({
        title: "Error",
        description: `Failed to update ${fieldName === 'inventoryEnabled' ? 'inventory' : 'sample collection'} setting`,
        variant: "destructive"
      });
    } finally {
      setIsAutoSaving(false);
    }
  };

  const onSubmit = async (data: FormValues) => {
    try {
      await apiClient.patch("/settings", data);
      await refresh();
      toast({ title: "Updated", description: "System settings saved." });

      if (isOnboarding && typeof onContinue === "function") {
        onContinue();
      }

    } catch (err) {
      console.error("❌ Save failed:", err);
      toast({ title: "Error", description: "Failed to save", variant: "destructive" });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lab System</CardTitle>
        <CardDescription>
          Manage your laboratory's general settings.
        </CardDescription>
      </CardHeader>
      <div className="px-4 sm:px-6 space-y-6">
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

            <FormField name="timezone" control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Timezone</FormLabel>
                <FormControl><Input {...field} /></FormControl>
              </FormItem>
            )} />

            {/* -----------Inventory Switch------------------- */}
            <FormField name="inventoryEnabled" control={form.control} render={({ field }) => (
              <FormItem>
                <div className="py-6 px-6 border bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-xl shadow-sm mb-6 flex items-center justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <Package className="h-6 w-6 text-blue-500 dark:text-blue-400" />
                    <div>
                      <span className="text-lg font-semibold text-foreground dark:text-white block">
                        Enable Inventory Management
                      </span>
                      <span className="text-sm text-muted-foreground dark:text-gray-400">
                        Track stock levels and manage supplies
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isAutoSaving && (
                      <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                    )}
                    <Switch
                      checked={field.value}
                      onCheckedChange={(checked) => handleSwitchChange('inventoryEnabled', checked)}
                      disabled={isAutoSaving}
                      className="data-[state=checked]:bg-blue-600 dark:data-[state=checked]:bg-blue-500 data-[state=unchecked]:bg-gray-300 dark:data-[state=unchecked]:bg-gray-600"
                    />
                  </div>
                </div>
              </FormItem>
            )} />

            {/* -----------Sample Collection Switch------------------- */}
            <FormField name="sampleCollectionEnabled" control={form.control} render={({ field }) => (
              <FormItem>
                <div className="py-6 px-6 border bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-xl shadow-sm mb-6 flex items-center justify-between hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-3">
                    <TestTube className="h-6 w-6 text-green-500 dark:text-green-400" />
                    <div>
                      <span className="text-lg font-semibold text-foreground dark:text-white block">
                        Enable Sample Collection
                      </span>
                      <span className="text-sm text-muted-foreground dark:text-gray-400">
                        Manage sample tracking and collection process
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isAutoSaving && (
                      <Loader2 className="h-4 w-4 animate-spin text-green-500" />
                    )}
                    <Switch
                      checked={field.value}
                      onCheckedChange={(checked) => handleSwitchChange('sampleCollectionEnabled', checked)}
                      disabled={isAutoSaving}
                      className="data-[state=checked]:bg-green-600 dark:data-[state=checked]:bg-green-500 data-[state=unchecked]:bg-gray-300 dark:data-[state=unchecked]:bg-gray-600"
                    />
                  </div>
                </div>
              </FormItem>
            )} />

            <FormField name="invoiceFooter" control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Invoice Footer</FormLabel>
                <FormControl><Textarea rows={3} {...field} /></FormControl>
              </FormItem>
            )} />

            <div className="pt-4 flex">
              <Button type="submit" disabled={isSaving || isAutoSaving}>
                {isSaving ? "Saving..." : isOnboarding ? "Save & Continue" : "Save Changes"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </Card>
  );
}
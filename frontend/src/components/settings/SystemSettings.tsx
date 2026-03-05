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
import { Package, TestTube, Loader2, XCircle, ClipboardCheck, Workflow } from "lucide-react";
import { fa } from "zod/v4/locales";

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
  sampleCollectionMode: z.enum(["advanced", "basic", "disabled"]).default("disabled"),
  requireReportApproval : z.boolean().default(false),
  allowEditingAfterApproval: z.boolean().default(false)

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
  const [savingField, setSavingField] = useState<string | null>(null);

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
      sampleCollectionMode: "disabled",  // ✅ Fixed
      requireReportApproval: false,
      allowEditingAfterApproval:false

    },
  });

  useEffect(() => {
    apiClient.get("/settings")
      .then((res) => {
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
          sampleCollectionMode: "disabled",  // ✅ Fixed
          requireReportApproval: false,
          allowEditingAfterApproval:false,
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

  // ✅ Handler for boolean switches
  const handleSwitchChange = async (fieldName: keyof FormValues, value: boolean) => {
    setSavingField(fieldName);
    setIsAutoSaving(true);

    try {
      form.setValue(fieldName, value, { shouldDirty: true });
      await apiClient.patch("/settings", { [fieldName]: value });
      await refresh();

      toast({
        title: "Updated",
        description: `${fieldName === 'inventoryEnabled' ? 'Inventory' : 'Setting'} ${value ? 'enabled' : 'disabled'}`,
      });
    } catch (err) {
      console.error("❌ Switch update failed:", err);
      form.setValue(fieldName, !value);
      toast({
        title: "Error",
        description: `Failed to update setting`,
        variant: "destructive"
      });
    } finally {
      setIsAutoSaving(false);
      setSavingField(null);
    }
  };

  // ✅ Handler for sample collection mode (enum)
  const handleSampleCollectionChange = async (value: "advanced" | "basic" | "disabled") => {
    setSavingField("sampleCollectionMode");
    setIsAutoSaving(true);

    try {
      form.setValue("sampleCollectionMode", value, { shouldDirty: true });
      await apiClient.patch("/settings", { sampleCollectionMode: value });
      await refresh();

      toast({
        title: "Updated",
        description: `Sample collection mode set to ${value}`,
      });
    } catch (err) {
      console.error("❌ Sample collection update failed:", err);
      toast({
        title: "Error",
        description: "Failed to update sample collection mode",
        variant: "destructive"
      });
    } finally {
      setIsAutoSaving(false);
      setSavingField(null);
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
            {/* Currency & Date Format */}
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

            {/* Time Format & Language */}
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

            {/* Timezone */}
            <FormField name="timezone" control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Timezone</FormLabel>
                <FormControl><Input {...field} /></FormControl>
              </FormItem>
            )} />

            {/* Inventory Switch */}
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
                    {savingField === 'inventoryEnabled' && (
                      <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                    )}
                    <Switch
                      checked={field.value}
                      onCheckedChange={(checked) => handleSwitchChange('inventoryEnabled', checked)}
                      disabled={!!savingField}
                      className="data-[state=checked]:bg-blue-600 dark:data-[state=checked]:bg-blue-500 data-[state=unchecked]:bg-gray-300 dark:data-[state=unchecked]:bg-gray-600"
                    />
                  </div>
                </div>
              </FormItem>
            )} />

            {/* Sample Collection Mode - Segmented Control */}
            <FormField
              name="sampleCollectionMode"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm hover:shadow-md transition-all">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-2.5 rounded-full bg-gradient-to-r from-green-500 to-emerald-500">
                        <TestTube className="h-5 w-5 text-white" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          Sample Collection Mode
                        </h3>
                        <p className="text-sm text-gray-500">
                          Choose how samples are collected
                        </p>
                      </div>
                      {savingField === 'sampleCollectionMode' && (
                        <div className="flex items-center gap-1.5 text-sm text-green-600">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Saving</span>
                        </div>
                      )}
                    </div>

                    {/* Segmented Control */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 rounded-xl bg-gray-100 dark:bg-gray-800">
                      {[
                        { value: 'disabled', label: 'Disabled', icon: XCircle },
                        { value: 'basic', label: 'Basic', icon: ClipboardCheck },
                        { value: 'advanced', label: 'Advanced', icon: Workflow }
                      ].map((option) => {
                        const Icon = option.icon;
                        const isSelected = field.value === option.value;

                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => handleSampleCollectionChange(option.value as any)}
                            disabled={!!savingField}
                            className={`relative flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-all w-full                              ${isSelected
                              ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                          >
                            <Icon className={`h-4 w-4 ${isSelected ? 'text-green-500' : ''}`} />
                            {option.label}
                            {isSelected && (
                              <div className="absolute -top-1 -right-1">
                                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Live Preview */}
                    <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-800">
                      <div className="flex items-center gap-3">
                        <div className={`w-1 h-8 rounded-full ${field.value === 'advanced' ? 'bg-green-500' :
                          field.value === 'basic' ? 'bg-blue-500' : 'bg-gray-400'
                          }`} />
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {field.value === 'disabled' && 'Collection disabled'}
                            {field.value === 'basic' && 'Basic collection enabled'}
                            {field.value === 'advanced' && 'Advanced workflow active'}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {field.value === 'disabled' && 'No sample tracking'}
                            {field.value === 'basic' && 'Samples recorded during registration'}
                            {field.value === 'advanced' && 'Full queue & technician management'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </FormItem>
              )}
            />

            <Card className="border border-gray-200 dark:border-gray-700 shadow-sm bg-gray-50 dark:bg-gray-900">
              <CardHeader>
                <CardTitle>Report Policies</CardTitle>
                <CardDescription>
                  Control report approval and editing behaviour
                </CardDescription>
              </CardHeader>

              <CardContent>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                  {/* Require Approval */}
                  <FormField
                    name="requireReportApproval"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem className="flex items-start justify-between border rounded-lg p-4">
                        <div className="space-y-1">
                          <p className="font-medium text-sm">
                            Require approval before report access
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Prevent download, print and share until approved
                          </p>
                        </div>

                        <Switch
                          checked={field.value}
                          onCheckedChange={(checked) =>
                            handleSwitchChange("requireReportApproval", checked)
                          }
                        />
                      </FormItem>
                    )}
                  />

                  {/* Allow Editing */}
                  <FormField
                    name="allowEditingAfterApproval"
                    control={form.control}
                    render={({ field }) => (
                      <FormItem className="flex items-start justify-between border rounded-lg p-4">
                        <div className="space-y-1">
                          <p className="font-medium text-sm">
                            Allow editing of approved reports
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Technologists can modify results even after pathologist approval.
                          </p>
                        </div>

                        <Switch
                          checked={field.value}
                          disabled={!form.watch("requireReportApproval")}
                          onCheckedChange={(checked) =>
                            handleSwitchChange("allowEditingAfterApproval", checked)
                          }
                        />
                      </FormItem>
                    )}
                  />

                </div>

              </CardContent>
            </Card>

            {/* Invoice Footer */}
            <FormField name="invoiceFooter" control={form.control} render={({ field }) => (
              <FormItem>
                <FormLabel>Invoice Footer</FormLabel>
                <FormControl><Textarea rows={3} {...field} /></FormControl>
              </FormItem>
            )} />

            {/* Submit Button */}
            <div className="pt-4 flex">
              <Button type="submit" disabled={isSaving || !!savingField}>
                {isSaving ? "Saving..." : isOnboarding ? "Save & Continue" : "Save Changes"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </Card>
  );
}
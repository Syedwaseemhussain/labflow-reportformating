/**
 * PatientRegistrationForm.tsx (reusable: create + edit)
 */

import React, { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { useToast, useErrorToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form, FormField, FormItem, FormLabel, FormControl, FormMessage,
} from "@/components/ui/form";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";

import { useAuth } from "@/contexts/AuthContext";
import { formatCnic, validateMobile } from "@/lib/validators";
import { calculateAge } from "@/lib/utils";
import { createPatient } from "@patients/utils/createPatient";
import { usePatientRegistration, patientFormSchema, PatientFormValues } from "@patients/hooks/usePatientRegistration";

// Constants
const ID_OPTIONS = [
  { value: "none", label: "None" },
  { value: "cnic", label: "CNIC" },
  { value: "bform", label: "B-Form" },
  { value: "passport", label: "Passport" },
  { value: "nicop", label: "NICOP" },
];

type Props = {
  onSubmitSuccess?: (p: any) => void;
  defaultValues?: Partial<PatientFormValues>;
  onSubmit?: (values: PatientFormValues) => Promise<void>;
  submitLabel?: string;
  isSubmitting?: boolean;
  submitTrigger?: number;
  showSubmitButton?: boolean;
  onChange?: (values: PatientFormValues) => void;
};

export default function PatientRegistrationForm({
  submitTrigger,
  onSubmitSuccess,
  defaultValues,
  onSubmit,
  submitLabel,
  isSubmitting = false,
  showSubmitButton = true,
  onChange,
}: Props) {
  const { token } = useAuth();
  const { registerPatient, isLoading, resolver } = usePatientRegistration();

  const form = useForm<PatientFormValues>({
    resolver,
    defaultValues: {
      fullName: "",
      dobMode: "dob",
      dateOfBirth: undefined,
      gender: "" as any,
      contactNumber: "",
      email: "",
      idType: "none",
      idNumber: "",
      parentCnic: "",
      guardianName: "",
      ...defaultValues,
    },
  });

  const formValues = form.watch();
  useEffect(() => {
    if (onChange) onChange(formValues);
    // eslint-disable-next-line
  }, [formValues, onChange]);

  const idType = form.watch("idType");
  const dobMode = form.watch("dobMode");
  const isCnicLike = idType === "cnic" || idType === "bform";

  // Handle external submit trigger
  useEffect(() => {
    if (submitTrigger && submitTrigger > 0) {
      form.handleSubmit(handleSubmit)();
    }
  }, [submitTrigger]);

  const handleSubmit = async (values: PatientFormValues) => {
    // Prepare data for submission - remove ageYears if present
    const submissionData = { ...values };

    if (values.dobMode === 'age' && values.ageYears) {
      // Calculate actual date from age
      const birthYear = new Date().getFullYear() - Math.floor(values.ageYears);
      submissionData.dateOfBirth = new Date(birthYear, 0, 1);
      delete submissionData.ageYears; // Remove the temporary field
    } else if (values.dobMode === 'age') {
      delete submissionData.ageYears; // Remove if empty
    }

    if (onSubmit) {
      await onSubmit(submissionData);
      return;
    }

    try {
      const result = await registerPatient(submissionData, token);

      if (result) {
        onSubmitSuccess?.(result);
        form.reset();
      }
    } catch (err) {
      // Error is already handled in the hook
      console.error("Registration error:", err);
    }
  };

  const busy = isLoading || isSubmitting;

  return (
    <div className="animate-fade-in">
      <h1 className="font-bold text-3xl mb-6">Patient Management</h1>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 w-full">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl><Input placeholder="Enter patient's full name" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="gender"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Gender</FormLabel>
                  <FormControl>
                    <select
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value)}
                    >
                      <option value="" disabled>Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="dobMode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="mb-2 block">Enter by</FormLabel>
                  <FormControl>
                    <div className="flex items-center gap-6">
                      {["dob", "age"].map((v) => (
                        <label key={v} className="flex items-center gap-2">
                          <input
                            type="radio"
                            value={v}
                            checked={field.value === v}
                            onChange={(e) => field.onChange(e.target.value)}
                            className="accent-primary"
                          />
                          <span className="uppercase">{v}</span>
                        </label>
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {dobMode === "dob" && (
              <FormField
                control={form.control}
                name="dateOfBirth"
                render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Date of Birth</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button variant="outline" className="w-full pl-3 text-left font-normal">
                            {field.value ? format(field.value, "PPP") : "Select date"}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          fromYear={1900}
                          toYear={new Date().getFullYear()}
                          captionLayout="dropdown"
                          classNames={{ caption_label: "hidden" }}
                          initialFocus
                          disabled={(date) => date > new Date()}
                        />
                      </PopoverContent>
                    </Popover>
                    {field.value && (
                      <span className="text-sm text-muted-foreground mt-1">
                        Age: {calculateAge(field.value)}
                      </span>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {dobMode === "age" && (
              <FormField
                control={form.control}
                name="ageYears"
                render={({ field }) => {
                  const years = Number(field.value || 0);
                  const birthYear = years > 0 ? (new Date().getFullYear() - Math.floor(years)) : null;
                  return (
                    <FormItem>
                      <FormLabel>Age (Years)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          placeholder="e.g. 5"
                          value={field.value || ""}
                          onChange={(e) => field.onChange(e.target.valueAsNumber)}
                        />
                      </FormControl>
                      {birthYear && (
                        <span className="text-sm text-muted-foreground mt-1">
                          Birth year: {birthYear}
                        </span>
                      )}
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />
            )}

            <FormField
              control={form.control}
              name="contactNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Contact Number</FormLabel>
                  <FormControl><Input placeholder="03XXXXXXXXX" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl><Input placeholder="Enter email (optional)" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="idType"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel className="mb-2 block">ID Type</FormLabel>
                  <FormControl>
                    <div className="flex flex-wrap items-center gap-6">
                      {ID_OPTIONS.map((opt) => (
                        <label key={opt.value} className="flex items-center space-x-2">
                          <input
                            type="radio"
                            value={opt.value}
                            checked={field.value === opt.value}
                            onChange={(e) => field.onChange(e.target.value)}
                            className="accent-primary"
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {idType !== "none" && (
              <FormField
                control={form.control}
                name="idNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {idType === "bform" ? "B-Form Number" : idType === "cnic" ? "CNIC Number" : "ID Number"}
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder={isCnicLike ? "12345-1234567-1" : "Enter ID Number"}
                        value={isCnicLike ? formatCnic(field.value || "") : field.value || ""}
                        onChange={(e) => field.onChange(isCnicLike ? formatCnic(e.target.value) : e.target.value)}
                        maxLength={isCnicLike ? 15 : 50}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {idType === "bform" && (
              <>
                <FormField
                  control={form.control}
                  name="parentCnic"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Parent CNIC (optional)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="12345-1234567-1"
                          value={field.value || ""}
                          onChange={(e) => field.onChange(formatCnic(e.target.value))}
                          maxLength={15}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="guardianName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Guardian Name (if no Parent CNIC)</FormLabel>
                      <FormControl><Input placeholder="Guardian full name" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}
          </div>

          {showSubmitButton && (
            <div className="flex justify-center sm:justify-end">
              <Button type="submit" disabled={busy}>
                {submitLabel ?? (busy ? "Registering..." : "Register Patient")}
              </Button>
            </div>
          )}
        </form>
      </Form>
    </div>
  );
}
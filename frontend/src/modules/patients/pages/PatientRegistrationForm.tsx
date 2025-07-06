
// PatientRegistrationForm.tsx
/**
 * PatientRegistrationForm.tsx
 *
 * This component renders the registration form for patients. It supports child and adult patients,
 * performs validation using Zod, and integrates with the backend API to register a new patient.
 * Toast notifications are used to show success or error feedback.
 * Centralized utilities like `calculateAge`, `formatCnic`, and `validateMobile` are used for logic handling.
 */

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast, useErrorToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { PatientSearch } from "@/components/patients/PatientSearch";
import { useNavigate } from "react-router-dom";
import { PatientCard } from "@patients/components/patients/PatientCard";
import { cn } from "@/lib/utils";
import { apiClient } from "@/lib/api";
import { mobileZod } from "@/lib/constants";
import { useAuth } from "@/contexts/AuthContext"; // ✅ Get lab info and token
import { useTestOptions } from "@/hooks/useTestOptions";
import { formatCnic, validateMobile } from "@/lib/validators";
import { calculateAge } from "@/lib/utils";
import { createPatient } from "@patients/utils/createPatient";
import { useDoctorReferrals } from "@/hooks/Doctors/useDoctorReferrals";




const referredByOptions = ["Dr. A", "Dr. B", "Dr. C"];

// Zod schema with conditional validation for CNIC or Parent CNIC
const formSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  dateOfBirth: z.date({ required_error: "Date of birth is required" }),
  gender: z.string({ required_error: "Please select a gender" }),
  contactNumber: z.string().refine(validateMobile, "Invalid mobile number"),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
  referredBy: z.string().optional(),
  isChild: z.boolean().default(false),
  cnic: z.string().optional(),
  parentCnic: z.string().optional(),
}).refine((data) => {
  if (data.isChild && !data.parentCnic?.trim()) return false;
  if (!data.isChild && !data.cnic?.trim()) return false;
  return true;
}, {
  message: "CNIC or Parent CNIC is required",
  path: ["cnic"]
});

/**
 * PatientRegistrationForm
 * Handles patient creation flow using a single form with dynamic child/adult logic.
 */
export default function PatientRegistrationForm({ onSubmitSuccess, defaultValues }: any) {
  const { token, user } = useAuth();
  const { showError } = useErrorToast();
  const { toast } = useToast();

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  const isSubmitting = form.formState.isSubmitting;

  // Submits form to backend API and returns newly created patient
  const onSubmit = async (values: any) => {
    try {
      const res = await createPatient(values, token, user?.labName, user?._id);

      const { patient, loginPassword } = res;

      toast({
        title: "Patient Registered",
        description: `${patient.fullName} added. Password: ${loginPassword}`,
      });

      onSubmitSuccess?.(patient); // send only the patient object
    } catch (error) {
      console.error("Registration error:", error);
      showError("Registration Failed", error);
    }
  };


  return (
    <div className="animate-fade-in">
      <h1 className="font-bold text-3xl mb-6">Patient Management</h1>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 w-full">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {/* Full Name */}
            <FormField control={form.control} name="fullName" render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name</FormLabel>
                <FormControl>
                  <Input placeholder="Enter patient's full name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            {/* Date of Birth with Age Calculation */}
            <FormField control={form.control} name="dateOfBirth" render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Date of Birth</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        className="w-full pl-3 text-left font-normal"
                      >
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
                     classNames={{
                          caption_label: "hidden", // ✅ hides the default month/year title
                        }}
                      initialFocus
                      disabled={(date) => date > new Date()} // ✅ disallow future dates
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
            )} />

            {/* Child Checkbox */}
            <FormField control={form.control} name="isChild" render={({ field }) => (
              <FormItem>
                <Label>
                  <input
                    type="checkbox"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                    className="mr-2"
                  />
                  Is this a child without CNIC?
                </Label>
              </FormItem>
            )} />

            {/* CNIC or Parent CNIC */}
            {!form.watch("isChild") ? (
              <FormField control={form.control} name="cnic" render={({ field }) => (
                <FormItem>
                  <FormLabel>CNIC</FormLabel>
                  <FormControl>
                    <Input placeholder="12345-1234567-1" value={field.value} onChange={(e) => field.onChange(formatCnic(e.target.value))} maxLength={15} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            ) : (
              <FormField control={form.control} name="parentCnic" render={({ field }) => (
                <FormItem>
                  <FormLabel>Parent CNIC</FormLabel>
                  <FormControl>
                    <Input placeholder="12345-1234567-1" value={field.value} onChange={(e) => field.onChange(formatCnic(e.target.value))} maxLength={15} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            )}

            {/* Gender */}
            <FormField control={form.control} name="gender" render={({ field }) => (
              <FormItem>
                <FormLabel>Gender</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />

            {/* Contact Number */}
            <FormField control={form.control} name="contactNumber" render={({ field }) => (
              <FormItem>
                <FormLabel>Contact Number</FormLabel>
                <FormControl>
                  <Input placeholder="03XXXXXXXXX" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            {/* Email */}
            <FormField control={form.control} name="email" render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input placeholder="Enter email (optional)" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            {/* Referred By */}
           {/* <FormField control={form.control} name="referredBy" render={({ field }) => (
              <FormItem>
                <FormLabel>Referred By</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Doctor" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {referredByOptions.map((doc) => (
                      <SelectItem key={doc} value={doc}>{doc}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem> */}

          </div>

          {/* Submit Button */}
          <div className="flex justify-center sm:justify-end">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Registering..." : "Register Patient"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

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

// -------------------- Constants --------------------
const IdTypeEnum = z.enum(["none", "cnic", "bform", "passport", "nicop"]);
const CNIC_REGEX = /^\d{5}-\d{7}-\d{1}$/;

const ID_OPTIONS = [
  { value: "none", label: "None" },
  { value: "cnic", label: "CNIC" },
  { value: "bform", label: "B-Form" },
  { value: "passport", label: "Passport" },
  { value: "nicop", label: "NICOP" },
];

// -------------------- Schema --------------------
const formSchema = z
  .object({
    fullName: z.string().min(2, "Name must be at least 2 characters"),

    dobMode: z.enum(["dob", "age"]).default("dob"),
    dateOfBirth: z.date().optional(),
    ageYears: z.coerce.number().int().min(0).max(120).optional(),

    gender: z.string().min(1, "Please select a gender"),
    contactNumber: z.string().refine(validateMobile, "Invalid mobile number"),
    email: z.string().email().optional().or(z.literal("")),
    address: z.string().optional(),
    referredBy: z.string().optional(),

    idType: IdTypeEnum.default("none"),
    idNumber: z.string().optional(),

    parentCnic: z.string().optional(),
    guardianName: z.string().optional(),

    cnic: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.dobMode === "dob") {
      if (!data.dateOfBirth) {
        ctx.addIssue({ code: "custom", path: ["dateOfBirth"], message: "Date of birth is required" });
      } else if (data.dateOfBirth > new Date()) {
        ctx.addIssue({ code: "custom", path: ["dateOfBirth"], message: "DOB cannot be in the future" });
      }
    } else {
      if (!data.ageYears || data.ageYears <= 0) {
        ctx.addIssue({ code: "custom", path: ["ageYears"], message: "Age in years is required" });
      }
    }

    if (data.idType !== "none") {
      if (!data.idNumber?.trim()) {
        ctx.addIssue({ code: "custom", path: ["idNumber"], message: "ID Number is required for selected ID Type" });
      } else if ((data.idType === "cnic" || data.idType === "bform") && !CNIC_REGEX.test(data.idNumber)) {
        ctx.addIssue({ code: "custom", path: ["idNumber"], message: "Invalid CNIC/B-Form format (#####-#######-#)" });
      }
    }

    if (data.idType === "bform") {
      const hasParent = !!data.parentCnic?.trim();
      const hasGuardian = !!data.guardianName?.trim();
      if (!hasParent && !hasGuardian) {
        ctx.addIssue({ code: "custom", path: ["parentCnic"], message: "Provide Parent CNIC or Guardian Name for B-Form" });
      }
    }
  });

export type FormValues = z.infer<typeof formSchema>;

type Props = {
  onSubmitSuccess?: (p: any) => void;
  defaultValues?: Partial<FormValues>;
  onSubmit?: (values: FormValues) => Promise<void>;
  submitLabel?: string;
  isSubmitting?: boolean;
};

// -------------------- Component --------------------
export default function PatientRegistrationForm({
  onSubmitSuccess,
  defaultValues,
  onSubmit,
  submitLabel,
  isSubmitting,
}: Props) {
  const { token } = useAuth();
  const { toast } = useToast();
  const { showError } = useErrorToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: "",
      dobMode: "dob",
      dateOfBirth: undefined as unknown as Date,
      ageYears: undefined,
      gender: "",
      contactNumber: "",
      email: "",
      address: "",
      referredBy: "",
      idType: "none",
      idNumber: "",
      parentCnic: "",
      guardianName: "",
      cnic: "",
      ...defaultValues,
    },
  });

  const internalSubmitting = form.formState.isSubmitting;
  const busy = typeof isSubmitting === "boolean" ? isSubmitting : internalSubmitting;

  const idType = form.watch("idType");
  const dobMode = form.watch("dobMode");
  const isCnicLike = idType === "cnic" || idType === "bform";

  // ---- DOB mode cleaning (skip first run) ----
  const prevDobModeRef = useRef<string | null>(null);
  useEffect(() => {
    const prev = prevDobModeRef.current;
    prevDobModeRef.current = dobMode;
    if (prev === null) return;

    if (dobMode === "dob") {
      form.setValue("ageYears", undefined);
      form.clearErrors("ageYears");
    } else {
      form.setValue("dateOfBirth", undefined as unknown as Date);
      form.clearErrors("dateOfBirth");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dobMode]);

  // ---- ID type cleaning (skip first run; only when user changes type) ----
  const prevIdTypeRef = useRef<string | null>(null);
  useEffect(() => {
    const prev = prevIdTypeRef.current;
    prevIdTypeRef.current = idType;
    if (prev === null) return;
    if (prev === idType) return;

    form.setValue("idNumber", "");
    form.clearErrors("idNumber");

    if (idType !== "bform") {
      form.setValue("parentCnic", "");
      form.setValue("guardianName", "");
      form.clearErrors(["parentCnic", "guardianName"] as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idType]);

  const handleSubmit = async (values: FormValues) => {
    if (onSubmit) {
      await onSubmit(values);
      return;
    }

    try {
      const usingDob = values.dobMode === "dob";
      const birthYear = usingDob
        ? values.dateOfBirth!.getFullYear()
        : new Date().getFullYear() - Math.floor(Number(values.ageYears || 0));

      const payload = {
        fullName: values.fullName,
        gender: values.gender,
        contactNumber: values.contactNumber,
        email: values.email,
        dobPrecision: usingDob ? "date" : "year",
        dateOfBirth: usingDob ? values.dateOfBirth : undefined,
        birthYear,
        idType: values.idType,
        idNumber:
          values.idType === "cnic" || values.idType === "bform"
            ? formatCnic(values.idNumber || "")
            : values.idNumber?.trim(),
        parentCnic: values.parentCnic ? formatCnic(values.parentCnic) : undefined,
        guardianName: values.guardianName,
      };
       if (!payload.email || payload.email.trim() === "") {
        delete payload.email;
      }

      const { patient, loginPassword } = await createPatient(payload, token);
      toast({
        title: "Patient Registered",
        description: `${patient.fullName} added. ${loginPassword ? `Password: ${loginPassword}` : ""}`,
      });

      onSubmitSuccess?.(patient);
      form.reset();
    } catch (err) {
      console.error(err);
      showError("Registration Failed", err);
    }
  };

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
                        <Input type="number" min={0} placeholder="e.g. 5" {...field} />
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

          <div className="flex justify-center sm:justify-end">
            <Button type="submit" disabled={busy}>
              {submitLabel ?? (busy ? "Registering..." : "Register Patient")}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

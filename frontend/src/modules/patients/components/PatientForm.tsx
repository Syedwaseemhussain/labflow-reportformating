import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { calculateAge } from "@/lib/utils";
import { formatCnic } from "@/lib/validators";

// ---- Schema ----
const formSchema = z.object({
  fullName: z.string().min(2, { message: "Name must be at least 2 characters" }),
  dob: z.string().refine((val) => {
    if (!val) return false;
    const inputDate = new Date(val);
    const today = new Date(); today.setHours(0,0,0,0);
    return inputDate <= today;
  }, { message: "Date of birth cannot be in the future." }),
  gender: z.string({ required_error: "Please select a gender" }),
  contact: z.string().regex(/^03\d{2}-?\d{7}$/, { message: "Mobile must be in 03XX-XXXXXXX format" }),

  cnic: z.string().optional().or(z.literal("")),
  parentCnic: z.string().optional().or(z.literal("")),
  isChild: z.boolean().default(false),
  email: z.string().email({ message: "Invalid email address" }).optional().or(z.literal("")),
}).superRefine((data, ctx) => {
  const CNIC_REGEX = /^\d{5}-\d{7}-\d{1}$/;

  if (data.isChild) {
    if (!data.parentCnic || !CNIC_REGEX.test(data.parentCnic)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Parent CNIC is required for child patients in 12345-1234567-1 format.",
        path: ["parentCnic"],
      });
    }
  } else {
    if (!data.cnic || !CNIC_REGEX.test(data.cnic)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "CNIC is required for adults in 12345-1234567-1 format.",
        path: ["cnic"],
      });
    }
  }
});

export type FormValues = z.infer<typeof formSchema>;

interface PatientFormProps {
  initialData?: Partial<FormValues>;
  onSubmit: (data: FormValues) => void;
  isSubmitting?: boolean;
  submitLabel?: string;
  showCalculatedAge?: boolean;
}

export function PatientForm({
  initialData,
  onSubmit,
  isSubmitting = false,
  submitLabel = "Save Patient",
  showCalculatedAge = false,
}: PatientFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fullName: initialData?.fullName || "",
      dob: initialData?.dob || "",
      gender: initialData?.gender || "",
      contact: initialData?.contact || "",
      cnic: initialData?.cnic || "",
      parentCnic: initialData?.parentCnic || "",
      isChild: initialData?.isChild || false,
      email: initialData?.email || "",
    },
  });

  const onSubmitForm = (data: FormValues) => {
    // Normalize formatted inputs (safety – though mapping edit dialog me bhi ho raha)
    const payload: FormValues = {
      ...data,
      cnic: data.isChild ? "" : (data.cnic ? formatCnic(data.cnic) : ""),
      parentCnic: data.isChild ? (data.parentCnic ? formatCnic(data.parentCnic) : "") : "",
      contact: autoDashContact(data.contact),
      email: data.email || "", // keep empty string (aap dialog me undefined clean kar rahe ho)
    };
    onSubmit(payload);
  };

  // Reset on initialData change
  useEffect(() => {
    form.reset({
      fullName: initialData?.fullName || "",
      dob: initialData?.dob || "",
      gender: initialData?.gender || "",
      contact: initialData?.contact || "",
      cnic: initialData?.cnic || "",
      parentCnic: initialData?.parentCnic || "",
      isChild: initialData?.isChild || false,
      email: initialData?.email || "",
    });
  }, [initialData]); // eslint-disable-line react-hooks/exhaustive-deps

  // Watchers
  const isChild = form.watch("isChild");
  const dobValue = form.watch("dob");
  const calculatedAge = dobValue ? calculateAge(dobValue) : "";

  // Toggle cleaning: child/adult switch par opposite field clear
  useEffect(() => {
    if (isChild) {
      form.setValue("cnic", "");
    } else {
      form.setValue("parentCnic", "");
    }
  }, [isChild]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmitForm)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Full Name */}
          <FormField
            control={form.control}
            name="fullName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name *</FormLabel>
                <FormControl>
                  <Input placeholder="Enter patient's full name" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* DOB */}
          <FormField
            control={form.control}
            name="dob"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date of Birth *</FormLabel>
                <FormControl>
                  <Input type="date" max={new Date().toISOString().slice(0, 10)} {...field} />
                </FormControl>
                {showCalculatedAge && field.value && (
                  <span className="text-sm text-muted-foreground mt-1">
                    Age: {calculateAge(field.value)}
                  </span>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Gender (controlled Select) */}
          <FormField
            control={form.control}
            name="gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Gender *</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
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
            )}
          />

          {/* Contact (auto-dash) */}
          <FormField
            control={form.control}
            name="contact"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contact Number *</FormLabel>
                <FormControl>
                  <Input
                    placeholder="03XX-XXXXXXX"
                    value={field.value}
                    onChange={(e) => field.onChange(autoDashContact(e.target.value))}
                    maxLength={12} // 03XX-XXXXXXX (12 incl dash)
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Is Child? */}
          <FormField
            control={form.control}
            name="isChild"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center gap-3 mt-1">
                  <input
                    id="isChild"
                    type="checkbox"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                    className="form-checkbox h-5 w-5 text-blue-600 rounded focus:ring-0 border-gray-300"
                  />
                  <label htmlFor="isChild" className="font-medium text-base cursor-pointer select-none">
                    Is Child?
                  </label>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* CNIC (adults) */}
          {!isChild && (
            <FormField
              control={form.control}
              name="cnic"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>CNIC *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="12345-1234567-1"
                      value={field.value}
                      onChange={(e) => field.onChange(formatCnic(e.target.value))}
                      maxLength={15}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {/* Parent CNIC (children) */}
          {isChild && (
            <FormField
              control={form.control}
              name="parentCnic"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parent CNIC *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="12345-1234567-1"
                      value={field.value}
                      onChange={(e) => field.onChange(formatCnic(e.target.value))}
                      maxLength={15}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {/* Email */}
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input placeholder="Enter email address" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {submitLabel}
        </Button>
      </form>
    </Form>
  );
}

/** Helpers */
function autoDashContact(raw: string) {
  // Normalize non-digits
  const digits = raw.replace(/\D/g, "").slice(0, 11); // 11 digits max (03 + 2 + 7)
  if (digits.length <= 4) return digits;              // 03XX
  return `${digits.slice(0,4)}-${digits.slice(4)}`;   // 03XX-XXXXXXX
}

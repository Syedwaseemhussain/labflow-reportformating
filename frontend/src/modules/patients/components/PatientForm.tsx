import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { calculateAge } from "@/lib/utils"; // Utility function for runtime age
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { formatCnic, validateMobile } from "@/lib/validators";



const formSchema = z.object({
  fullName: z.string().min(2, { message: "Name must be at least 2 characters" }),
  dob: z.string().refine((val) => {
    if (!val) return false;
    const inputDate = new Date(val);
    const today = new Date();
    today.setHours(0,0,0,0);
    return inputDate <= today;
  }, { message: "Date of birth cannot be in the future." }),
  gender: z.string({ required_error: "Please select a gender" }),
  contact: z.string().regex(/^03\d{2}-?\d{7}$/, { message: "Mobile must be in 03XX-XXXXXXX format" }),

  // CNIC: Only required for adults (isChild: false)
  cnic: z.string().optional().or(z.literal("")),

  // Parent CNIC: Only required for child (isChild: true)
  parentCnic: z.string().optional().or(z.literal("")),

  isChild: z.boolean().default(false),
  email: z.string().email({ message: "Invalid email address" }).optional().or(z.literal("")),
})
.superRefine((data, ctx) => {
  if (data.isChild) {
    // Child: parentCnic required and valid pattern
    if (!data.parentCnic || !/^\d{5}-\d{7}-\d{1}$/.test(data.parentCnic)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Parent CNIC is required for child patients in 12345-1234567-1 format.",
        path: ["parentCnic"],
      });
    }
  } else {
    // Adult: cnic required and valid pattern
    if (!data.cnic || !/^\d{5}-\d{7}-\d{1}$/.test(data.cnic)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "CNIC is required for adults in 12345-1234567-1 format.",
        path: ["cnic"],
      });
    }
  }
});


type FormValues = z.infer<typeof formSchema>;

interface PatientFormProps {
  initialData?: Partial<FormValues>;
  onSubmit: (data: FormValues) => void;
  isSubmitting?: boolean;
  submitLabel?: string;
  showCalculatedAge?: boolean; // Extra prop to display calculated age from DOB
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
  const onSubmitForm = (data) => {
      console.log("🧪 SUBMIT CLICKED! Data:", data);
      onSubmit(data);

    };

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
    }, [initialData, form]);
//console.log("🧪 CNIC in initialData:", initialData.cnic);


  // Watch DOB for age calculation
  const dobValue = form.watch("dob");
  const calculatedAge = dobValue ? calculateAge(dobValue) : "";

console.log("Form Errors:", form.formState.errors);
console.log("Form Values:", form.getValues());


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
          {/* DOB (Date of Birth)*/}
          <FormField
            control={form.control}
            name="dob"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Date of Birth *</FormLabel>
                <FormControl>
                  <Input type="date" max={new Date().toISOString().slice(0, 10)} {...field} />
                </FormControl>
               {field.value && (
                            <span className="text-sm text-muted-foreground mt-1">
                              Age: {calculateAge(field.value)}
                            </span>
                          )}
                          <FormMessage />
                      </FormItem>
            )} />

          {/* Gender */}
          <FormField
            control={form.control}
            name="gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Gender *</FormLabel>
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
            )}
          />
          {/* Contact */}
          <FormField
            control={form.control}
            name="contact"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contact Number *</FormLabel>
                <FormControl>
                  <Input placeholder="03XX-XXXXXXX" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
                    onChange={e => field.onChange(e.target.checked)}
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


          {/* CNIC (adults only) */}
          {!form.watch("isChild") && (
              <FormField control={form.control} name="cnic" render={({ field }) => (
                <FormItem>
                  <FormLabel>CNIC *</FormLabel>
                  <FormControl>
                    <Input placeholder="12345-1234567-1"
                    value={field.value}
                    onChange={(e) => field.onChange(formatCnic(e.target.value))}
                    maxLength={15}  />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          {/* Parent CNIC (children only) */}
          {form.watch("isChild") && (
            <FormField
              control={form.control}
              name="parentCnic"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parent CNIC *</FormLabel>
                  <FormControl>
                    <Input placeholder="12345-1234567-1"
                     value={field.value}
                     onChange={(e) => field.onChange(formatCnic(e.target.value))}
                     maxLength={15}/>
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


    <Button type="submit" as="button" disabled={isSubmitting} className="w-full">
          {submitLabel}
       </Button>
      </form>
    </Form>
  );
}

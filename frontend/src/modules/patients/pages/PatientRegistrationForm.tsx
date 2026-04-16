/**
 * PatientRegistrationForm.tsx (reusable: create + edit)
 */
import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";

import { useAuth } from "@/contexts/AuthContext";
import { formatCnic } from "@/lib/validators";
import { calculateAge, dobFromAge } from "@/lib/utils";
import {
  usePatientRegistration,
  PatientFormValues,
} from "../hooks/usePatientRegistration";
import { useToast } from "@/components/ui/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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

const PatientRegistrationForm = React.memo(({
  submitTrigger,
  onSubmitSuccess,
  defaultValues,
  onSubmit,
  submitLabel,
  isSubmitting = false,
  showSubmitButton = true,
  onChange,
}: Props) => {
  const { token } = useAuth();
  const { registerPatient, isLoading, resolver } = usePatientRegistration();
  const { toast } = useToast();

  const form = useForm<PatientFormValues>({
    resolver,
    defaultValues: {
      patientId: "",
      isManualPatientId: false,
      mrNo: "",
      isManualmrNo: false,
      patientType: "normal",
      defaultDiscount: 0,
      fullName: "",
      dobMode: "age",
      dateOfBirth: undefined,
      ageYears: undefined,
      ageMonths: undefined,
      ageDays: undefined,
      gender: "" as any,
      contactNumber: "",
      noMobile: false,
      email: "",
      idType: "none",
      idNumber: "",
      parentCnic: "",
      guardianName: "",
      ...defaultValues,
    },
    shouldUnregister: false,
    mode: "onBlur", // ✅ Performance: sirf blur par validate
  });

  // ✅ Performance: onChange with debounce
  useEffect(() => {
    if (!onChange) return;

    let timeoutId: NodeJS.Timeout;
    const subscription = form.watch((values) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        onChange(values as PatientFormValues);
      }, 300); // 300ms debounce
    });

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeoutId);
    };
  }, [form, onChange]);

  const idType = form.watch("idType");
  const dobMode = form.watch("dobMode");
  const noMobile = form.watch("noMobile");
  const patientType = form.watch("patientType");
  const isManualPatientId = form.watch("isManualPatientId");
  const isManualmrNo = form.watch("isManualmrNo");

  // ✅ Performance: memoized values
  const isCnicLike = React.useMemo(() =>
    idType === "cnic" || idType === "bform",
    [idType]
  );

  const idPlaceholder = React.useMemo(() => {
    if (idType === "bform") return "B-Form Number";
    if (idType === "cnic") return "CNIC Number";
    return "ID Number";
  }, [idType]);

  // external trigger
  useEffect(() => {
    if (submitTrigger && submitTrigger > 0) {
      form.handleSubmit(handleSubmit)();
    }
  }, [submitTrigger, form]);

  const handleSubmit = async (values: PatientFormValues) => {
    const submissionData: any = { ...values };

    if (values.dobMode === "age") {
      const y = values.ageYears || 0;
      const m = values.ageMonths || 0;
      const d = values.ageDays || 0;

      if (y + m + d <= 0) {
        toast({
          title: "Invalid",
          description: "Please enter at least one age value (years, months, or days)",
          variant: "destructive",
        });
        return;
      }

      const computedDob = dobFromAge(y, m, d);
      submissionData.dobPrecision = "date";
      submissionData.dateOfBirth = computedDob;
      submissionData.birthYear = computedDob.getFullYear();
      delete submissionData.ageYears;
      delete submissionData.ageMonths;
      delete submissionData.ageDays;
    } else if (values.dobMode === "dob" && values.dateOfBirth) {
      submissionData.dobPrecision = "date";
      submissionData.dateOfBirth = values.dateOfBirth;
      submissionData.birthYear = values.dateOfBirth.getFullYear();
      delete submissionData.ageYears;
    } else {
      toast({
        title: "Invalid",
        description: "Please provide either Age or Date of Birth",
        variant: "destructive",
      });
      return;
    }

    try {
      const result = await (onSubmit
        ? onSubmit(submissionData)
        : registerPatient(submissionData, token));
      if (result) {
        onSubmitSuccess?.(result);
        form.reset();
      }
    } catch (err) {
      console.error("Registration error:", err);
    }
  };

  const busy = isLoading || isSubmitting;

  return (
    <div className="animate-fade-in">
      <h1 className="font-bold text-3xl mb-2">Patient Management</h1>
      <p className="text-muted-foreground mb-6">
        Register a new patient or update patient details
      </p>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-6 w-full"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {/* Full Name */}
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter patient's full name"
                      {...field}
                      onChange={(e) => {
                        // ✅ Performance: debounce heavy operation
                        const value = e.target.value;
                        const timeoutId = setTimeout(() => {
                          const capitalized = value
                            .toLowerCase()
                            .split(' ')
                            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                            .join(' ');
                          field.onChange(capitalized);
                        }, 100);
                        return () => clearTimeout(timeoutId);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Gender */}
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
                      <option value="" disabled>
                        Select gender
                      </option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* DOB Mode */}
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

            {/* Date of Birth */}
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
                          <Button
                            variant="outline"
                            className="w-full pl-3 text-left font-normal"
                          >
                            {field.value
                              ? format(field.value, "PPP")
                              : "Select date"}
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

            {/* Age Mode */}
            {dobMode === "age" && (
              <div className="space-y-2">
                <FormLabel>Age</FormLabel>
                <div className="grid grid-cols-3 gap-2">
                  <FormField
                    control={form.control}
                    name="ageYears"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={120}
                            placeholder="Years"
                            value={field.value ?? ""}
                            onChange={(e) =>
                              field.onChange(
                                e.target.value ? Number(e.target.value) : undefined
                              )
                            }
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="ageMonths"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={11}
                            placeholder="Months"
                            value={field.value ?? ""}
                            onChange={(e) =>
                              field.onChange(
                                e.target.value ? Number(e.target.value) : undefined
                              )
                            }
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="ageDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            max={31}
                            placeholder="Days"
                            value={field.value ?? ""}
                            onChange={(e) =>
                              field.onChange(
                                e.target.value ? Number(e.target.value) : undefined
                              )
                            }
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>
                {((form.watch("ageYears") || 0) + (form.watch("ageMonths") || 0) + (form.watch("ageDays") || 0)) > 0 && (
                  <span className="text-sm text-muted-foreground mt-1">
                    Approx. DOB: {format(dobFromAge(form.watch("ageYears") || 0, form.watch("ageMonths") || 0, form.watch("ageDays") || 0), "PPP")}
                  </span>
                )}
                <FormField
                  control={form.control}
                  name="ageYears"
                  render={() => <FormMessage />}
                />
              </div>
            )}

            {/* Contact Number + No Mobile Checkbox */}
            <div className="flex flex-col gap-2">
              <FormField
                control={form.control}
                name="contactNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Contact Number{" "}
                      {!noMobile && <span className="text-red-500">*</span>}
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="03XXXXXXXXX"
                        {...field}
                        disabled={noMobile}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* ✅ Checkbox */}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="noMobile"
                  checked={noMobile}
                  onChange={(e) => {
                    form.setValue("noMobile", e.target.checked);
                    if (e.target.checked) form.setValue("contactNumber", "");
                  }}
                  className="h-4 w-4"
                />
                <label htmlFor="noMobile" className="text-sm text-muted-foreground">
                  Patient has no mobile number
                </label>
              </div>
            </div>

            {/* Email */}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter email (optional)" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Patient ID */}
            <FormField
              control={form.control}
              name="patientId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Patient ID (System / Old MR No)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Auto-generated or Enter manually"
                      {...field}
                      disabled={!isManualPatientId}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Checkbox for manual ID */}
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="isManualPatientId"
                checked={isManualPatientId}
                onChange={(e) => {
                  form.setValue("isManualPatientId", e.target.checked);
                  if (!e.target.checked) form.setValue("patientId", "");
                }}
                className="h-4 w-4"
              />
              <label htmlFor="isManualPatientId" className="text-sm text-muted-foreground">
                Enter old MR No manually
              </label>
            </div>

            {/* Hospital MR No */}
            <FormField
              control={form.control}
              name="mrNo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hospital MR No (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter Hospital MR No"
                      {...field}
                      disabled={!isManualmrNo}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Checkbox for MR No */}
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="isManualmrNo"
                checked={isManualmrNo}
                onChange={(e) => {
                  form.setValue("isManualmrNo", e.target.checked);
                  if (!e.target.checked) form.setValue("mrNo", "");
                }}
                className="h-4 w-4"
              />
              <label htmlFor="isManualmrNo" className="text-xs text-muted-foreground">
                Check to enable input for Hospital MR No
              </label>
            </div>

            {/* Patient Type */}
            <FormField
              control={form.control}
              name="patientType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Patient Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="subsidized">Subsidized</SelectItem>
                      <SelectItem value="charity">Charity</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Discount Field */}
            {patientType !== "normal" && (
              <FormField
                control={form.control}
                name="defaultDiscount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      {patientType === "charity"
                        ? "Charity Discount (%)"
                        : "Subsidized Discount (%)"}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Enter %"
                        min={0}
                        max={100}
                        value={field.value ?? ""}
                        onChange={(e) =>
                          field.onChange(e.target.value ? Number(e.target.value) : undefined)
                        }
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* ID Type */}
            <FormField
              control={form.control}
              name="idType"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel className="mb-2 block">ID Type</FormLabel>
                  <FormControl>
                    <div className="flex flex-wrap items-center gap-6">
                      {ID_OPTIONS.map((opt) => (
                        <label
                          key={opt.value}
                          className="flex items-center space-x-2"
                        >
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

            {/* ID Number */}
            {idType !== "none" && (
              <FormField
                control={form.control}
                name="idNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{idPlaceholder}</FormLabel>
                    <FormControl>
                      <Input
                        placeholder={isCnicLike ? "12345-1234567-1" : "Enter ID Number"}
                        value={isCnicLike ? formatCnic(field.value || "") : field.value || ""}
                        onChange={(e) =>
                          field.onChange(
                            isCnicLike ? formatCnic(e.target.value) : e.target.value
                          )
                        }
                        maxLength={isCnicLike ? 15 : 50}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Parent CNIC + Guardian */}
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
                          onChange={(e) =>
                            field.onChange(formatCnic(e.target.value))
                          }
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
                      <FormControl>
                        <Input placeholder="Guardian full name" {...field} />
                      </FormControl>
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
});

export default PatientRegistrationForm;
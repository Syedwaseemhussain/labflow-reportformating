import { useState, useCallback } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiClient } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";
import { formatCnic } from "@/lib/validators";

// Schema
export const PatientRegistrationSchema = z.object({
  patientId: z.string().optional(),
  isManualPatientId: z.boolean().default(false),
  mrNo: z.string().optional(),
  isManualmrNo: z.boolean().default(false),
  patientType: z.enum(["normal", "subsidized", "charity"]).default("normal"),
  defaultDiscount: z.number().min(0).max(100).default(0),
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  gender: z.enum(["male", "female", "other"]),
  dobMode: z.enum(["dob", "age"]).default("dob"),
  dateOfBirth: z.date().optional(),
  ageYears: z.coerce.number().int().min(0).max(120).optional(),
  ageMonths: z.coerce.number().int().min(0).max(11).optional(),
  ageDays: z.coerce.number().int().min(0).max(31).optional(),
  contactNumber: z.string().optional(), noMobile: z.boolean().default(false),
  email: z.string().email().optional().or(z.literal("")),
  idType: z.enum(["none", "cnic", "bform", "passport", "nicop"]).default("none"),
  idNumber: z.string().optional(),
  parentCnic: z.string().optional(),
  guardianName: z.string().optional(),
  //   address: z.string().optional(),
  //   referredBy: z.string().optional(),
}).superRefine((data, ctx) => {
  // ✅ MOBILE VALIDATION LOGIC
  if (!data.noMobile) {
    // If noMobile NOT checked, contactNumber is required
    if (!data.contactNumber?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["contactNumber"],
        message: "Contact number is required when 'No Mobile' is not checked"
      });
    } else if (!/^03\d{9}$/.test(data.contactNumber)) {
      ctx.addIssue({
        code: "custom",
        path: ["contactNumber"],
        message: "Invalid mobile number format (03XXXXXXXXX)"
      });
    }
  }
  // ✅ EXISTING DOB VALIDATION
  if (data.dobMode === "dob") {
    if (!data.dateOfBirth) {
      ctx.addIssue({ code: "custom", path: ["dateOfBirth"], message: "Date of birth is required" });
    } else if (data.dateOfBirth > new Date()) {
      ctx.addIssue({ code: "custom", path: ["dateOfBirth"], message: "DOB cannot be in the future" });
    }
  } else if (data.dobMode === "age") {
    const totalAge = (data.ageYears || 0) + (data.ageMonths || 0) + (data.ageDays || 0);
    if (totalAge <= 0) {
      ctx.addIssue({ code: "custom", path: ["ageYears"], message: "Enter at least one age value (years, months, or days)" });
    }
  }

  if (data.idType !== "none") {
    if (!data.idNumber?.trim()) {
      ctx.addIssue({ code: "custom", path: ["idNumber"], message: "ID Number is required for selected ID Type" });
    } else if (
      (data.idType === "cnic" || data.idType === "bform") &&
      !/^\d{5}-\d{7}-\d{1}$/.test(data.idNumber)
    ) {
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
  if (data.isManualPatientId) {
    if (!data.patientId?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["patientId"],
        message: "Patient ID / MR No is required if Manual ID is enabled",
      });
    }
  }
  // 🔥 MR No validation
  if (data.isManualmrNo) {
    if (!data.mrNo?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["mrNo"],
        message: "Hospital MR No is required when manual MR is enabled",
      });
    }
  }



});

export type PatientFormValues = z.infer<typeof PatientRegistrationSchema>;

// Utility
function cleanPayload(obj: any) {
  return Object.fromEntries(
    Object.entries(obj).filter(
      ([, v]) => v !== "" && v !== undefined && v !== null
    )
  );
}

// Hook
export function usePatientRegistration() {
  const [isLoading, setIsLoading] = useState(false);
  const [lastPatient, setLastPatient] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const registerPatient = useCallback(async (data: PatientFormValues, token?: string) => {
    setIsLoading(true);
    setError(null);

    // Frontend validation
    const parse = PatientRegistrationSchema.safeParse(data);
    if (!parse.success) {
      const msg = parse.error.issues.map(i => i.message).join(", ");
      setError(msg);
      setIsLoading(false);
      throw new Error(msg);
    }

    // Payload formatting
    const usingDob = data.dobMode === "dob";
    const payload = cleanPayload({
      patientId: data.isManualPatientId ? data.patientId : undefined,
      mrNo: data.isManualmrNo ? data.mrNo : undefined,
      patientType: data.patientType,
      defaultDiscount: data.patientType !== "normal" ? data.defaultDiscount ?? 0 : 0,
      fullName: data.fullName,
      gender: data.gender,
      contactNumber: data.noMobile ? "" : data.contactNumber, // ✅ Send empty if no mobile
      //noMobile: data.noMobile, // ✅ Send the flag to backend
      email: data.email || undefined,
      dobPrecision: usingDob ? "date" : "year",
      dateOfBirth: usingDob && data.dateOfBirth ? data.dateOfBirth.toISOString() : undefined,
      birthYear: data.birthYear,
      //birthYear: !usingDob && data.ageYears ? new Date().getFullYear() - Math.floor(data.ageYears) : undefined,
      idType: data.idType,
      idNumber: (data.idType === "cnic" || data.idType === "bform") && data.idNumber
        ? formatCnic(data.idNumber)
        : data.idNumber,
      parentCnic: data.parentCnic ? formatCnic(data.parentCnic) : undefined,
      guardianName: data.guardianName,
    });
    //console.log("🚀 Final payload to backend:", payload);


    try {
      const res = await apiClient.post(
        "/patients",
        payload,
        token ? { headers: { Authorization: `Bearer ${token}` } } : {}
      );
      const patientData = res.data?.patient || res.data;
      setLastPatient(patientData);
      setIsLoading(false);
      return patientData;
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || "Registration failed";
      setError(errorMsg);
      setIsLoading(false);

      toast({
        title: "Registration Failed",
        description: errorMsg,
        variant: "destructive",
      });

      throw err;
    }
  }, [toast]);

  return {
    registerPatient,
    isLoading,
    error,
    lastPatient,
    resolver: zodResolver(PatientRegistrationSchema),
    PatientRegistrationSchema,
  };
}
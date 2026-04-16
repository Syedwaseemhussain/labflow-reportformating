import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import LoadingScreen from "@/components/LoadingScreen";
import PatientRegistrationForm, {
  FormValues,
} from "@/modules/patients/pages/PatientRegistrationForm";
import { formatCnic } from "@/lib/validators";
import { dobFromAge } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  patient: any | null | undefined;
  onSave?: (p: any) => void;
};

export function PatientEditDialog({ open, onClose, patient, onSave }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { token } = useAuth();

  // ---- Build defaults for the reusable form (create/edit same form) ----
  const defaultValues = useMemo<Partial<FormValues>>(() => {
    if (!patient) {
      return {
        fullName: "",
        gender: "",
        contactNumber: "",
        email: "",
        dobMode: "dob",
        dateOfBirth: undefined,
        ageYears: undefined,
        ageMonths: undefined,
        ageDays: undefined,
        idType: "none",
        idNumber: "",
        parentCnic: "",
        guardianName: "",
        patientId: "",
        isManualPatientId: false,
        patientType: "normal",
        defaultDiscount: 0,

      };
    }

    const dobMode: "dob" | "age" =
      patient.dobPrecision === "year" ? "age" : "dob";
    const dateOfBirth =
      patient.dobPrecision === "date" && patient.dateOfBirth
        ? new Date(patient.dateOfBirth)
        : undefined;
    const ageYears =
      patient.dobPrecision === "year" && patient.birthYear
        ? new Date().getFullYear() - Number(patient.birthYear)
        : undefined;

    const rawType = (patient.idType ?? "").toString().trim().toLowerCase();
    let idType: "none" | "cnic" | "bform" | "passport" | "nicop" = "none";
    let idNumber = "";

    if (rawType === "cnic") {
      idType = "cnic";
      idNumber = patient.idNumber || patient.cnic || "";
    } else if (rawType === "bform") {
      idType = "bform";
      idNumber = patient.bFormNumber || patient.idNumber || "";
    } else if (rawType === "passport" || rawType === "nicop") {
      idType = rawType as typeof idType;
      idNumber = patient.idNumber || "";
    } else if (patient.cnic) {
      idType = "cnic";
      idNumber = patient.cnic;
    }

    return {
      fullName: patient.fullName || "",
      gender: (patient.gender || "").toLowerCase().trim(),
      contactNumber: patient.contactNumber || "",
      email: patient.email || "",
      dobMode,
      dateOfBirth,
      ageYears,
      ageMonths: undefined as number | undefined,
      ageDays: undefined as number | undefined,
      idType,
      idNumber,
      parentCnic: patient.parentCnic || "",
      guardianName: patient.guardianName || "",
      patientId: patient.patientId || "",
      isManualPatientId: !!patient.patientId,
      patientType: patient.patientType || "normal",
      defaultDiscount: patient.defaultDiscount || 0,
    };
  }, [patient]);

  // ---- Submit (PATCH only) ----
  const handlePatch = async (values: FormValues) => {
    if (!patient?._id) return;
    setIsSubmitting(true);
    try {
      const payload: any = {
        fullName: values.fullName,
        gender: values.gender,
        contactNumber: values.contactNumber,
        email: values.email?.trim() || undefined,
        idType: values.idType,
        parentCnic: values.parentCnic ? formatCnic(values.parentCnic) : undefined,
        guardianName: values.guardianName?.trim() || undefined,
        mrNo: values.mrNo?.trim() ?? "",
      };

      // ✅ DOB / Age handling
      if (values.dobMode === "age") {
        const y = values.ageYears || 0;
        const m = values.ageMonths || 0;
        const d = values.ageDays || 0;
        if (y + m + d > 0) {
          const computedDob = dobFromAge(y, m, d);
          payload.dobPrecision = "date";
          payload.dateOfBirth = computedDob;
          payload.birthYear = computedDob.getFullYear();
        }
      } else if (values.dobMode === "dob" && values.dateOfBirth) {
        payload.dobPrecision = "date";
        payload.dateOfBirth = values.dateOfBirth;
        delete payload.birthYear; // 👈 dob mode me birthYear nahi bhejna
      }

      // ✅ ID cleanup
      if (values.idType === "cnic" || values.idType === "bform") {
        payload.idNumber = formatCnic(values.idNumber || "");
      } else {
        payload.idNumber = values.idNumber?.trim();
      }

      // ❌ null / empty fields mat bhejo
      ["email", "dateOfBirth", "parentCnic", "guardianName", "idNumber"].forEach(
        (k) => {
          if (!payload[k]) delete payload[k];
        }
      );

      const res = await apiClient.patch(`/patients/${patient._id}`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      onSave?.(res.data);
      toast({
        title: "Patient Updated",
        description: "Patient information has been successfully updated.",
      });
      onClose?.();
    } catch (e: any) {
      toast({
        title: "Update Failed",
        description:
          e?.response?.data?.message ||
          e?.message ||
          "There was an error updating the patient.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Patient</DialogTitle>
        </DialogHeader>

        {!patient ? (
          <LoadingScreen />
        ) : (
          <>
            <PatientRegistrationForm
              key={patient._id}
              defaultValues={defaultValues}
              onSubmit={handlePatch}
              submitLabel={isSubmitting ? "Updating..." : "Update Patient"}
              isSubmitting={isSubmitting}
              onSubmitSuccess={onSave}
            />
            <DialogFooter>
              <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
                Cancel
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

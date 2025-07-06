import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { PatientForm } from "./PatientForm";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api"; // central axios instance
import { useAuth } from "@/contexts/AuthContext"; // or wherever you store auth context
import LoadingScreen from "@/components/LoadingScreen";

// Utility function to calculate age from DOB
import { calculateAge } from "@/lib/utils";

export function PatientEditDialog({ open, onClose, patient, onSave }) {
    // console.log("🧪 PatientEditDialog received patient:", patient);
  function formatDateForInput(date) {
    if (!date) return "";
    if (typeof date === "string" && date.includes("T")) {
      return date.slice(0, 10);
    }
    if (typeof date === "object" && "$date" in date) {
      return date["$date"].slice(0, 10);
    }
    return date;
  }
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { token, labId } = useAuth();

  if (!patient) return <LoadingScreen/>;

  // Map API fields to form fields
  const initialData = {
    fullName: patient.fullName || "",
    dob: formatDateForInput(patient.dob || patient.dateOfBirth),
            gender: patient.gender? patient.gender.toLowerCase().trim() : "",
             // ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1).toLowerCase().trim(): "",
    contact: patient.contactNumber || patient.contact || "",
    isChild: !!patient.isChild,
      cnic: patient.cnic || "",
      parentCnic: patient.parentCnic || "",
    email: patient.email || "",

  };

  const handleSave = async (formData) => {
     //console.log("🧪 handleSave called with:", formData);
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        dateOfBirth: formData.dob, // backend expects dateOfBirth!
        contactNumber: formData.contact, // backend expects contactNumber!
        isChild: formData.isChild,
        email: formData.email && formData.email.trim() !== "" ? formData.email : undefined,

      };
      delete payload.dob;
      delete payload.contact;

//console.log("🔥 Payload being sent:", payload);

      const res = await apiClient.patch(
        `/patients/${patient._id}`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      onSave(res.data);
      toast({
        title: "Patient Updated",
        description: "Patient information has been successfully updated.",
      });
      onClose();
    } catch (error) {
      toast({
        title: "Update Failed",
        description: error?.response?.data?.message || "There was an error updating the patient. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} >
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Patient Information</DialogTitle>
        </DialogHeader>

        <PatientForm
          initialData={initialData}
          onSubmit={handleSave}
          isSubmitting={isSubmitting}
          submitLabel={isSubmitting ? "Updating..." : "Update Patient"}
          showCalculatedAge
        />

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

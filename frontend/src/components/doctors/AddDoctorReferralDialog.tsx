import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { DoctorReferral } from "@/types/doctor";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast"; // ✅ Import toast if not imported

interface AddDoctorReferralDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAddReferral: (data: DoctorReferral) => void;
  initialData?: DoctorReferral | null;
}

// ✅ Specialization Options
const specializationOptions = ["Cardiologist", "Neurologist", "Endocrinologist"];

export function AddDoctorReferralDialog({
  isOpen,
  onClose,
  onAddReferral,
  initialData,
}: AddDoctorReferralDialogProps) {
  const { register, handleSubmit, reset, setValue } = useForm<DoctorReferral>();
  const [contact, setContact] = useState<string>("");

  // ✅ specialization ka controlled state
  const [specialization, setSpecialization] = useState<string>("");

  useEffect(() => {
    if (initialData) {
      reset(initialData);
      setSpecialization(initialData.specialization || "");
    } else {
      reset();
      setSpecialization("");
    }
  }, [initialData, reset]);

  const onSubmit = (data: DoctorReferral) => {
    // ✅ Commission Validation
    if (isNaN(Number(data.commission))) {
      toast({
        variant: "destructive",
        title: "Invalid Commission",
        description: "Commission must be a valid number.",
      });
      return;
    }

    // ✅ Contact Number Validation
    const contactPattern = /^03\d{2}-\d{7}$/;
    if (!contactPattern.test(data.contact)) {
      toast({
        variant: "destructive",
        title: "Invalid Contact Number",
        description: "Contact must follow format: 03XX-XXXXXXX.",
      });
      return;
    }

    // ✅ Manually specialization inject into form data
    const finalData = {
      ...data,
      specialization,
    };

    // ✅ Pass to parent
    onAddReferral(finalData);
    reset();
    setSpecialization("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Doctor Referral" : "Add New Doctor Referral"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label>Doctor Name</Label>
            <Input {...register("doctorName", { required: true })} />
          </div>

          <div>
            <Label>Specialization</Label>

            {/* Dropdown */}
            <Select onValueChange={(value) => setSpecialization(value)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select specialization" />
              </SelectTrigger>
              <SelectContent>
                {specializationOptions.map((option, idx) => (
                  <SelectItem key={idx} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* OR Manual typing */}
            <Input
              placeholder="Or enter specialization manually"
              className="w-full mt-2"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
            />
          </div>

          <div>
            <Label>Contact Number</Label>
            <Input
                placeholder="03XX-XXXXXXX"
                value={contact}
                onChange={(e) => {
                  let value = e.target.value.replace(/\D/g, ""); // Remove non-numeric characters
                  if (value.length > 4) {
                    value = value.slice(0, 4) + '-' + value.slice(4);
                  }
                  setContact(value);
                  setValue("contact", value); // Update form value
                }}
              />
          </div>

          <div>
            <Label>Hospital/Clinic</Label>
            <Input {...register("hospital")} />
          </div>

          <div>
            <Label>Commission %</Label>
            <Input type="number" {...register("commission", { required: true })} />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {initialData ? "Update Doctor" : "Add Doctor"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { DoctorReferral } from "@/types/doctor";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";

interface AddDoctorReferralDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAddReferral: (data: DoctorReferral) => void;
  initialData?: DoctorReferral | null;
}

const specializationOptions = ["Cardiologist", "Neurologist", "Endocrinologist"];

export function AddDoctorReferralDialog({
  isOpen,
  onClose,
  onAddReferral,
  initialData,
}: AddDoctorReferralDialogProps) {
  const { register, handleSubmit, reset, setValue } = useForm<DoctorReferral>();
  const [contact, setContact] = useState<string>("");
  const [specialization, setSpecialization] = useState<string>("");
  const { user, token } = useAuth();

  useEffect(() => {
    if (initialData) {
      reset(initialData);
      setSpecialization(initialData.specialization || "");
      setContact(initialData.contact || initialData.mobile_number || "");
    } else {
      reset();
      setSpecialization("");
      setContact("");
    }
  }, [initialData, reset]);

  const onSubmit = (data: DoctorReferral) => {
    const commissionValue = Number(data.commission);

    if (isNaN(commissionValue) || commissionValue < 0 || commissionValue > 100) {
      toast({
        variant: "destructive",
        title: "Invalid Commission",
        description: "Commission must be a number between 0 and 100.",
      });
      return;
    }

    const contactPattern = /^03\d{2}-\d{7}$/;
    if (!contactPattern.test(data.contact)) {
      toast({
        variant: "destructive",
        title: "Invalid Contact Number",
        description: "Contact must follow format: 03XX-XXXXXXX.",
      });
      return;
    }

    onAddReferral({
      ...data,
      commission: commissionValue,
      specialization,
    });

    reset();
    setSpecialization("");
    setContact("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg p-0">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle>
            {initialData ? "Edit Doctor Referral" : "Add New Doctor Referral"}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="bg-white rounded-xl shadow-lg mx-auto px-6 pt-2 pb-6 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <Label>Doctor Name</Label>
              <Input
                {...register("doctorName", { required: true })}
                className="mt-1"
                placeholder="Dr. Ahmed Khan"
              />
            </div>
            <div>
              <Label>Specialization</Label>
              <Input
                placeholder="Select or type specialization"
                list="specialization-options"
                value={specialization}
                onChange={e => setSpecialization(e.target.value)}
                className="mt-1"
              />
              <datalist id="specialization-options">
                {specializationOptions.map(opt => (
                  <option key={opt} value={opt} />
                ))}
              </datalist>
              <div className="text-xs text-muted-foreground mt-1">
                Pick from suggestions or type your own. It will be saved.
              </div>
            </div>

            <div>
              <Label>Contact Number</Label>
              <Input
                placeholder="03XX-XXXXXXX"
                value={contact}
                {...register("contact")}
                onChange={e => {
                  let value = e.target.value.replace(/\D/g, "");
                  if (value.length > 4) {
                    value = value.slice(0, 4) + '-' + value.slice(4, 11);
                  }
                  setContact(value);
                  setValue("contact", value);
                }}
                className="mt-1"
              />
            </div>
            <div>
              <Label>Hospital/Clinic</Label>
              <Input
                {...register("hospital")}
                className="mt-1"
                placeholder="e.g. Shifa Hospital"
              />
            </div>
            <div>
              <Label>Commission %</Label>
              <Input
                type="number"
                min={0}
                max={100}
                {...register("commission", { required: true })}
                className="mt-1"
                placeholder="10"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t mt-6">
            <Button variant="outline" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="font-bold">
              {initialData ? "Update Doctor" : "Add Doctor"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

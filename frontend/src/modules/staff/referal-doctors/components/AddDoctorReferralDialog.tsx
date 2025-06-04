import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { DoctorReferral } from "@/types/doctor";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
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
      setContact(initialData.contact||  initialData.mobile_number  || "");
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initialData ? "Edit Doctor Referral" : "Add New Doctor Referral"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[80vh] overflow-y-auto px-1 sm:px-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Doctor Name</Label>
              <Input {...register("doctorName", { required: true })} />
            </div>

            <div>
              <Label>Specialization</Label>
              <Input
                placeholder="Select or type specialization"
                list="specialization-options"
                value={specialization}
                onChange={e => setSpecialization(e.target.value)}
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
                onChange={(e) => {
                  let value = e.target.value.replace(/\D/g, "");
                  if (value.length > 4) {
                    value = value.slice(0, 4) + '-' + value.slice(4, 11);
                  }
                  setContact(value);
                  setValue("contact", value);
                }}
              />
            </div>

            <div>
              <Label>Hospital/Clinic</Label>
              <Input {...register("hospital")} />
            </div>

            <div>
              <Label>Commission %</Label>
              <Input
                type="number"
                min={0}
                max={100}
                {...register("commission", { required: true })}
              />
            </div>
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

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AddDoctorReferralDialog({ isOpen, onClose, onAddReferral }) {
  const [doctorName, setDoctorName] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [contact, setContact] = useState("");
  const [hospital, setHospital] = useState("");
  const [commission, setCommission] = useState("");

  const handleSubmit = () => {
    const newReferral = {
      doctorName,
      specialization,
      contact,
      hospital,
      commission: parseFloat(commission),
      totalReferrals: 0,
    };
    onAddReferral(newReferral);
    // Reset form
    setDoctorName("");
    setSpecialization("");
    setContact("");
    setHospital("");
    setCommission("");
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Doctor Referral</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="doctorName" className="text-right">
              Doctor Name
            </Label>
            <Input
              id="doctorName"
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="specialization" className="text-right">
              Specialization
            </Label>
            <Select value={specialization} onValueChange={setSpecialization}>
              <SelectTrigger className="col-span-3">
                <SelectValue placeholder="Select specialization" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Cardiologist">Cardiologist</SelectItem>
                <SelectItem value="Endocrinologist">Endocrinologist</SelectItem>
                <SelectItem value="Neurologist">Neurologist</SelectItem>
                <SelectItem value="Oncologist">Oncologist</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="contact" className="text-right">
              Contact Number
            </Label>
            <Input
              id="contact"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="hospital" className="text-right">
              Hospital/Clinic
            </Label>
            <Input
              id="hospital"
              value={hospital}
              onChange={(e) => setHospital(e.target.value)}
              className="col-span-3"
            />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="commission" className="text-right">
              Commission %
            </Label>
            <Input
              id="commission"
              type="number"
              value={commission}
              onChange={(e) => setCommission(e.target.value)}
              className="col-span-3"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!doctorName || !specialization || !commission}>
            Add Doctor
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

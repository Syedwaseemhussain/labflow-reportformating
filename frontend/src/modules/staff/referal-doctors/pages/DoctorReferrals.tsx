import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DoctorReferralTable } from "@doctor-referrals/components/DoctorReferralTable";
import { AddDoctorReferralDialog } from "@doctor-referrals/components/AddDoctorReferralDialog";
import { UserPlus } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useDoctorReferrals } from "@doctor-referrals/hooks/useDoctorReferrals";
import { DoctorReferral } from "@/types/doctor"; // ✅ make sure this type is imported
import LoadingScreen from "@/components/LoadingScreen";
import { IfHasPermission } from "@/components/secure/IfHasPermission";



export default function DoctorReferrals() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<DoctorReferral | null>(null);

  const {
    referrals,
    loading,
    createReferral,
    removeReferral,
    updateReferral, // ✅ added from hook
  } = useDoctorReferrals();

  const handleEdit = (doctor: DoctorReferral) => {
    setEditingDoctor(doctor);
    setIsAddDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsAddDialogOpen(false);
    setEditingDoctor(null);
  };

  if (loading) return <LoadingScreen/>;

  return (
  //  <IfHasPermission permission="view_doctor_referrals">
      <div className="animate-fade-in">
        <div className="flex justify-between items-center mb-6">
          <h1 className="font-bold text-3xl flex items-center gap-2">Panel Doctors</h1>
         <IfHasPermission permission="add_referral">
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Add Doctor
          </Button>
         </IfHasPermission>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Panel Doctors Network</CardTitle>
          </CardHeader>
          <CardContent>
            <DoctorReferralTable
              referrals={referrals}
              onDelete={removeReferral}
              onEdit={handleEdit}
            />
          </CardContent>
        </Card>

        <AddDoctorReferralDialog
          isOpen={isAddDialogOpen}
          onClose={handleCloseDialog}
          onAddReferral={editingDoctor ? updateReferral : createReferral}
          initialData={editingDoctor}
        />
      </div>
  //   </IfHasPermission>

  );
}

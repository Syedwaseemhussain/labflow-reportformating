import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DoctorReferralTable } from "@/components/doctors/DoctorReferralTable";
import { AddDoctorReferralDialog } from "@/components/doctors/AddDoctorReferralDialog";
import { UserPlus } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

const initialDoctorReferrals = [
  {
    id: "DR-001",
    doctorName: "Dr. Ahmed Khan",
    specialization: "Cardiologist",
    contact: "+92 300 1234567",
    hospital: "City Hospital",
    commission: 15,
    totalReferrals: 25,
    patients: [
      { name: "John Doe", testType: "Lipid Profile", date: "2025-04-15" },
      { name: "Sarah Smith", testType: "Thyroid Panel", date: "2025-04-10" },
    ],
  },
  {
    id: "DR-002",
    doctorName: "Dr. Fatima Ahmed",
    specialization: "Endocrinologist",
    contact: "+92 321 7654321",
    hospital: "General Hospital",
    commission: 12,
    totalReferrals: 18,
    patients: [{ name: "Michael Brown", testType: "Diabetes Check", date: "2025-04-12" }],
  },
];

export default function DoctorReferrals() {
  const [doctorReferrals, setDoctorReferrals] = useState(initialDoctorReferrals);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const addDoctorReferral = (newReferral) => {
    setDoctorReferrals([
      ...doctorReferrals,
      {
        ...newReferral,
        id: `DR-${(doctorReferrals.length + 1).toString().padStart(3, "0")}`,
        totalReferrals: 0,
        patients: [],
      },
    ]);
    setIsAddDialogOpen(false);
  };

  return (
    <DashboardLayout>
      <div className="animate-fade-in">
        <div className="flex justify-between items-center mb-6">
          <h1 className="font-bold text-3xl flex items-center gap-2">Doctor Referrals</h1>
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Add Doctor
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Referral Network</CardTitle>
          </CardHeader>
          <CardContent>
            <DoctorReferralTable
              referrals={doctorReferrals}
              onUpdateReferrals={setDoctorReferrals}
            />
          </CardContent>
        </Card>

        <AddDoctorReferralDialog
          isOpen={isAddDialogOpen}
          onClose={() => setIsAddDialogOpen(false)}
          onAddReferral={addDoctorReferral}
        />
      </div>
    </DashboardLayout>
  );
}

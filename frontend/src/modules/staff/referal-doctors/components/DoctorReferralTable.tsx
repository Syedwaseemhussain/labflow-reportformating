import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit, Eye, Percent, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DoctorProfileView } from "./DoctorProfileView";
import { DoctorReferral } from "@/types/doctor"; // make sure this is correctly imported
import { useLabFormat } from "@/hooks/useLabFormat";
import { IfHasPermission } from "@/components/secure/IfHasPermission";


interface DoctorReferralTableProps {
  referrals: DoctorReferral[];
  onDelete?: (id: string) => void;
  onEdit?: (referral: DoctorReferral) => void;
}

export function DoctorReferralTable({ referrals, onEdit }: DoctorReferralTableProps) {
  const [selectedDoctor, setSelectedDoctor] = useState<DoctorReferral | null>(null);
  const { formatCurrency, formatDate } = useLabFormat();


  const calculateTotalCommission = (commission: number, totalReferrals: number) => {

    //return (commission * totalReferrals * 100).toFixed(2); // You can replace this with actual logic later
    return (commission * totalReferrals).toFixed(2);
  };

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Doctor ID</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Specialization</TableHead>
            <TableHead>Hospital</TableHead>
            <TableHead>Commission %</TableHead>
            <TableHead>Total Referrals</TableHead>
            <TableHead>Pending Commission</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {referrals.map((doctor) => (
            <TableRow key={doctor._id || doctor.id}>
              <TableCell>{doctor.doctorId}</TableCell>
              <TableCell>{doctor.doctorName}</TableCell>
              <TableCell>{doctor.specialization}</TableCell>
              <TableCell>{doctor.hospital}</TableCell>
              <TableCell>
                <Badge variant="secondary">
                  <Percent className="h-3 w-3 mr-1" /> {doctor.commission}%
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant="outline">
                  <Users className="h-3 w-3 mr-1" /> {doctor.totalReferrals}
                </Badge>
              </TableCell>
              <TableCell>
               {/* {formatCurrency(calculateTotalCommission(doctor.commission, doctor.totalReferrals))} */}
                {formatCurrency(doctor.pendingAmount)}
                </TableCell>
              <TableCell>
                <div className="flex gap-2">
                <IfHasPermission permission="view_profile">
                  <Button size="sm" variant="outline" onClick={() => setSelectedDoctor(doctor)}>
                    <Eye className="h-4 w-4 mr-1" /> View
                  </Button>
                </IfHasPermission>

                  <IfHasPermission permission="edit_referral">
                  <Button size="sm" onClick={() => onEdit?.(doctor)}>
                    <Edit className="h-4 w-4 mr-1" /> Edit
                  </Button>
                  </IfHasPermission>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={!!selectedDoctor} onOpenChange={() => setSelectedDoctor(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogTitle>Doctor Profile</DialogTitle>
          <DialogDescription>
            View detailed referral history and commission details of the selected doctor.
          </DialogDescription>

          {selectedDoctor && <DoctorProfileView doctor={selectedDoctor} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit, Eye, Percent, TestTube, Users } from "lucide-react";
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

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Doctor ID</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Specialization</TableHead>
            <TableHead>Hospital</TableHead>
            <TableHead>Incentive %</TableHead>
            <TableHead>Total Referrals</TableHead>
            <TableHead>Pending Incentive</TableHead>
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
                <div className="flex items-center gap-3 text-sm">
                  <div className="flex items-center gap-1 text-gray-600">
                    <Users className="h-3.5 w-3.5" />
                    <span className="font-semibold text-gray-900">{doctor.totalPatients || 0}</span>
                  </div>
                  <span className="text-gray-300">|</span>
                  <div className="flex items-center gap-1 text-gray-600">
                    <TestTube className="h-3.5 w-3.5" />
                    <span className="font-semibold text-gray-900">{doctor.totalReferrals || 0}</span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">patients / tests</p>
              </TableCell>
              <TableCell className="font-bold">
                {formatCurrency(doctor.pendingAmount || 0)}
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
            View detailed referral history and Incentive details of the selected doctor.
          </DialogDescription>

          {selectedDoctor && <DoctorProfileView doctor={selectedDoctor} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

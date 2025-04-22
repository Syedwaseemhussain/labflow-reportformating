import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit, Eye, Percent, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { DoctorProfileView } from "./DoctorProfileView";

export function DoctorReferralTable({ referrals, onUpdateReferrals }) {
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  const calculateTotalCommission = (commission, totalReferrals) => {
    return (commission * totalReferrals * 100).toFixed(2);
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
            <TableHead>Total Commission</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {referrals.map((doctor) => (
            <TableRow key={doctor.id}>
              <TableCell>{doctor.id}</TableCell>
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
                PKR {calculateTotalCommission(doctor.commission, doctor.totalReferrals)}
              </TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setSelectedDoctor(doctor)}>
                    <Eye className="h-4 w-4 mr-1" /> View
                  </Button>
                  <Button size="sm" variant="outline">
                    <Edit className="h-4 w-4 mr-1" /> Edit
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={!!selectedDoctor} onOpenChange={() => setSelectedDoctor(null)}>
        <DialogContent className="max-w-4xl">
          {selectedDoctor && <DoctorProfileView doctor={selectedDoctor} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
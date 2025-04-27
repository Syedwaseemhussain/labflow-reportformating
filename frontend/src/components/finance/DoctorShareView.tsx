import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import { useDoctorShares } from "@/hooks/Doctors/useDoctorShares";

const sampleDoctorShares = [
  {
    doctorName: "Dr. John Smith",
    testCount: 15,
    totalAmount: 3000,
    shareAmount: 750,
    sharePercentage: 25,
  },
  {
    doctorName: "Dr. Sarah Johnson",
    testCount: 12,
    totalAmount: 2400,
    shareAmount: 600,
    sharePercentage: 25,
  },
];

export function DoctorShareView() {
  const { doctorShares, loading } = useDoctorShares();

  const totalShares = doctorShares.reduce((sum, doc) => sum + (doc.totalCommissionEarned ?? 0), 0);

  if (loading) {
    return <div className="p-6">Loading Doctor Commission Data...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Total Doctor Shares</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(totalShares)}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Doctor Share Details</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doctor Name</TableHead>
                <TableHead>Total Referrals</TableHead>
                <TableHead>Total Earned</TableHead>
                <TableHead>Total Paid</TableHead>
                <TableHead className="text-right">Pending</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctorShares.map((doc: any) => (
                <TableRow key={doc.doctorId}>
                  <TableCell>{doc.doctorName}</TableCell>
                  <TableCell>{doc.totalReferrals}</TableCell>
                  <TableCell>{formatCurrency(doc.totalCommissionEarned)}</TableCell>
                  <TableCell>{formatCurrency(doc.totalCommissionPaid)}</TableCell>
                  <TableCell className="text-red-500 text-right">
                    {formatCurrency(doc.pendingAmount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
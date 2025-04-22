import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";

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
  const totalShares = sampleDoctorShares.reduce((sum, doc) => sum + doc.shareAmount, 0);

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
                <TableHead>Tests</TableHead>
                <TableHead>Total Amount</TableHead>
                <TableHead>Share %</TableHead>
                <TableHead className="text-right">Share Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sampleDoctorShares.map((doc) => (
                <TableRow key={doc.doctorName}>
                  <TableCell className="font-medium">{doc.doctorName}</TableCell>
                  <TableCell>{doc.testCount}</TableCell>
                  <TableCell>{formatCurrency(doc.totalAmount)}</TableCell>
                  <TableCell>{doc.sharePercentage}%</TableCell>
                  <TableCell className="text-right">{formatCurrency(doc.shareAmount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
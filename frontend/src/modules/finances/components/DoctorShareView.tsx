import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDoctorShares } from "@doctor-referrals/hooks/useDoctorShares";
import { useLabFormat } from "@/hooks/useLabFormat";
import { Users } from "lucide-react";  // 👈 Import icon

export function DoctorShareView({ startDate, endDate }: { startDate: string; endDate: string }) {
  const { doctorShares, loading } = useDoctorShares(startDate, endDate);
  const { formatCurrency } = useLabFormat();

  const totalShares = doctorShares.reduce((sum, doc) => sum + (doc.totalCommissionEarned ?? 0), 0);

  if (loading) {
    return <div className="p-6 text-muted-foreground">Loading Doctor Commission Data...</div>;
  }

  return (
    <div className="space-y-8 p-4">
      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between">
          <CardTitle className="text-lg md:text-xl font-semibold">
            Total Doctor Shares
          </CardTitle>
          <div className="text-2xl font-bold text-primary">
            {formatCurrency(totalShares)}
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            This is the total commission earned by all doctors so far.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Doctor Share Details</CardTitle>
        </CardHeader>
        <CardContent>
          {doctorShares.length === 0 ? (
            <p className="text-center text-muted-foreground py-6">No doctor share data available.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Total Referrals</TableHead>
                  <TableHead>Total Earned</TableHead>
                  <TableHead>Total Paid</TableHead>
                  <TableHead className="text-right">Pending</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {doctorShares.map((doc: any) => (
                  <TableRow key={doc.doctorId}>
                    <TableCell>


                        {doc.doctorName}

                    </TableCell>
                    <TableCell>
                        <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-muted-foreground" /> {/* 👈 user icon */}
                                {doc.totalReferrals}
                        </div>
                    </TableCell>
                    <TableCell>{formatCurrency(doc.totalCommissionEarned)}</TableCell>
                    <TableCell>{formatCurrency(doc.totalCommissionPaid)}</TableCell>
                    <TableCell className={`text-right ${doc.pendingAmount > 0 ? 'text-red-500 font-semibold' : 'text-muted-foreground'}`}>
                      {formatCurrency(doc.pendingAmount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

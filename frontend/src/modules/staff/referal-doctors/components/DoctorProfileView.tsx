import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DollarSign, Banknote ,Calendar, Users, Clock, Plus } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiClient } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useLabFormat } from "@/hooks/useLabFormat";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import { getLabDayRange } from "@/lib/dateUtils";

dayjs.extend(isBetween);

interface DoctorProfileProps {
  doctor: {
    id: string;
    doctorId: string;
    doctorName: string;
    specialization: string;
    hospital: string;
    contact: string;
    commission: number;
    totalReferrals: number;
    totalCommissionEarned: number;
    totalCommissionPaid: number;
  };
}

export function DoctorProfileView({ doctor }: DoctorProfileProps) {
  const doctorId = doctor.id || doctor.doctorId;
  const [fullDoctor, setFullDoctor] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);

  const LAB_TIMEZONE = "Asia/Karachi";
  const [rangeOption, setRangeOption] = useState("today");
  const { start: initialStart, end: initialEnd } = getLabDayRange(new Date(), LAB_TIMEZONE);
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);

  const { formatCurrency, formatDate } = useLabFormat();

  const [newPayment, setNewPayment] = useState({
    amount: '',
    paymentMethod: 'Cash' as const,
    notes: ''
  });

  const fetchDoctorDetails = async () => {
    try {
      const res = await apiClient.get(`doctors/by-id/${doctorId}`, {
        params: { startDate, endDate }
      });

      setFullDoctor(res.data);
     // console.log("fullDoctor raw:", res.data);

    } catch (error) {
      toast({ variant: "destructive", title: "Failed to fetch doctor details", description: "Please try again later." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (doctorId) fetchDoctorDetails();
  }, [doctorId, startDate, endDate]); // ✅ Now refetches when date range changes


  if (loading || !fullDoctor) return <div className="p-6">Loading Doctor Details...</div>;

  const totalReferrals = fullDoctor.totalReferrals ?? 0;
  const commissionRate = fullDoctor.commission ?? 0;
  const totalCommissionEarned = fullDoctor.totalCommissionEarned ?? 0;
  const totalCommissionPaid = fullDoctor.totalCommissionPaid ?? 0;
  const pendingAmount = totalCommissionEarned - totalCommissionPaid;

  const handleAddPayment = async () => {
    try {
      await apiClient.post("/doctors/payments", {
        doctorId: fullDoctor.doctorId,
        amount: Number(newPayment.amount),
        paymentMethod: newPayment.paymentMethod,
        notes: newPayment.notes,
      });

      toast({ title: "Payment Added", description: "Commission payment successfully recorded." });
      setNewPayment({ amount: '', paymentMethod: 'Cash', notes: '' });
      setIsPaymentDialogOpen(false);
      await fetchDoctorDetails();
    } catch (error) {
      toast({ title: "Failed to Add Payment", description: "Something went wrong.", variant: "destructive" });
    }
  };

  /*console.log(
    "Patient count:", fullDoctor?.patients?.length,
    "Payment count:", fullDoctor?.payments?.length,
    "Sample Patient:", fullDoctor?.patients?.[0],
    "Sample Payment:", fullDoctor?.payments?.[0]
  );*/


  return (
    <div className="space-y-6">
      {/* Doctor Info */}
      <Card>
        <CardHeader>
          <div className="flex items-start space-x-6">
            <Avatar className="h-20 w-20">
              <span className="text-2xl">{fullDoctor?.doctorName?.[0] || "?"}</span>
            </Avatar>
            <div className="space-y-2">
              <CardTitle className="text-2xl">{fullDoctor?.doctorName || "Unnamed Doctor"}</CardTitle>
              <div className="space-x-2">
                <Badge variant="secondary">{fullDoctor?.specialization || "Specialization N/A"}</Badge>
                <Badge variant="outline">{fullDoctor?.hospital || "Hospital N/A"}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{fullDoctor?.contact|| fullDoctor?.mobile_number || "No Contact Info"}</p>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Tabs defaultValue="overview" className="space-y-4">
        <div className="flex justify-between items-center flex-wrap gap-2 mb-4">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="history">Referral History</TabsTrigger>
            <TabsTrigger value="payments">Commission Payments</TabsTrigger>
          </TabsList>

          <div className="mt-1">
            <DateRangeFilterBar
              rangeOption={rangeOption}
              setRangeOption={setRangeOption}
              startDate={startDate}
              setStartDate={setStartDate}
              endDate={endDate}
              setEndDate={setEndDate}
              labTimezone={LAB_TIMEZONE}
            />
          </div>
        </div>



        {/* Overview */}
        <TabsContent value="overview" className="space-y-4">

          <div className="grid gap-4 md:grid-cols-3">
            {[
              { title: "Total Referrals", value: totalReferrals, icon: <Users className="h-4 w-4 text-muted-foreground" /> },
              { title: "Commission Rate", value: `${commissionRate}%`, icon: <Calendar className="h-4 w-4 text-muted-foreground" /> },
              { title: "Total Commission", value: formatCurrency(totalCommissionEarned), icon: <Banknote  className="h-4 w-4 text-muted-foreground" /> },
              { title: "Total Paid", value: formatCurrency(totalCommissionPaid), icon: <Banknote  className="h-4 w-4 text-muted-foreground" /> },
              { title: "Pending Amount", value: formatCurrency(pendingAmount), icon: <Clock className="h-4 w-4 text-muted-foreground" />, textColor: "text-red-500" }
            ].map((metric, idx) => (

              <Card key={idx}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{metric.title}</CardTitle>
                  {metric.icon}
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${metric.textColor || ""}`}>
                    {metric.value}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Referral History */}
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Referral History</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient Name</TableHead>
                    <TableHead>Test Name</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Commission Earned</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>

                  {fullDoctor?.patients?.length > 0 ? (
                    [...fullDoctor.patients]
                      .filter(entry =>
                        dayjs(entry.visitDate).utc().isBetween(
                          dayjs(startDate).utc(),
                          dayjs(endDate).utc(),
                          null,
                          '[]'
                        )
                      )

                      .sort((a, b) => new Date(b.visitDate) - new Date(a.visitDate))
                      .map((entry, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{entry.patient?.fullName || entry.patient || 'N/A'}</TableCell>
                          <TableCell>{entry.test?.testName || entry.test || 'N/A'}</TableCell>
                          <TableCell>{entry.visitDate ? formatDate(entry.visitDate) : 'N/A'}</TableCell>
                          <TableCell>{formatCurrency(entry.commissionEarned ?? 0)}</TableCell>
                        </TableRow>
                      ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">No referral history found</TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Commission Payments */}
        <TabsContent value="payments" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Commission Payments</h3>
            <Button onClick={() => setIsPaymentDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add Payment
            </Button>
          </div>
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payment ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Payment Method</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fullDoctor.payments
                    ?.filter(payment =>
                       payment.date &&
                       dayjs(payment.date).utc().isBetween(
                         dayjs(startDate).utc(),
                         dayjs(endDate).utc(),
                         null,
                         '[]'
                       )
                     )
                    .map((payment, index) => (
                      <TableRow key={index}>
                        <TableCell>{"PAY-" + payment.paymentId.slice(-6).toUpperCase()}</TableCell>
                        <TableCell>{payment.date ? formatDate(payment.date) : '-'}</TableCell>
                        <TableCell>{formatCurrency(payment.amount)}</TableCell>
                        <TableCell><Badge variant="outline">{payment.paymentMethod}</Badge></TableCell>
                        <TableCell>{payment.notes || '-'}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Payment Dialog */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Commission Payment</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="amount" className="text-right">Amount</Label>
              <Input
                id="amount"
                type="number"
                value={newPayment.amount}
                onChange={(e) => setNewPayment({ ...newPayment, amount: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Payment Method</Label>
              <Select
                value={newPayment.paymentMethod}
                onValueChange={(value) => setNewPayment({ ...newPayment, paymentMethod: value as any })}
              >
                <SelectTrigger className="col-span-3">
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="Bank">Bank Transfer</SelectItem>
                  <SelectItem value="EasyPaisa">EasyPaisa</SelectItem>
                  <SelectItem value="Jazz Cash">Jazz Cash</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="notes" className="text-right">Notes</Label>
              <Textarea
                id="notes"
                value={newPayment.notes}
                onChange={(e) => setNewPayment({ ...newPayment, notes: e.target.value })}
                className="col-span-3"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPaymentDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddPayment}>Add Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

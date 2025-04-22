import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DollarSign, Calendar, Users, Clock } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface DoctorProfileProps {
  doctor: {
    id: string;
    doctorName: string;
    specialization: string;
    hospital: string;
    contact: string;
    commission: number;
    totalReferrals: number;
    totalCommissionEarned: number;
    totalCommissionPaid: number;
    patients: Array<{
      name: string;
      invoiceId: string;
      testType: string;
      date: string;
      commissionEarned: number;
    }>;
    payments: Array<{
      paymentId: string;
      date: string;
      amount: number;
      paymentMethod: 'Cash' | 'Bank' | 'EasyPaisa' | 'Jazz Cash';
      notes?: string;
    }>;
  };
}

export function DoctorProfileView({ doctor }: DoctorProfileProps) {
  const [timeFrame, setTimeFrame] = useState<'daily' | 'weekly' | 'monthly' | 'custom'>('monthly');
  const pendingAmount = doctor.totalCommissionEarned - doctor.totalCommissionPaid;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-start space-x-6">
            <Avatar className="h-20 w-20">
              <span className="text-2xl">{doctor.doctorName[0]}</span>
            </Avatar>
            <div className="space-y-2">
              <CardTitle className="text-2xl">{doctor.doctorName}</CardTitle>
              <div className="space-x-2">
                <Badge variant="secondary">{doctor.specialization}</Badge>
                <Badge variant="outline">{doctor.hospital}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{doctor.contact}</p>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="history">Referral History</TabsTrigger>
          <TabsTrigger value="payments">Commission Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="flex justify-end mb-4">
            <Select value={timeFrame} onValueChange={(value: any) => setTimeFrame(value)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Select time frame" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="daily">Daily View</SelectItem>
                <SelectItem value="weekly">Weekly View</SelectItem>
                <SelectItem value="monthly">Monthly View</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Referrals</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{doctor.totalReferrals}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Commission Rate</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{doctor.commission}%</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Commission</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">PKR {doctor.totalCommissionEarned}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Paid</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">PKR {doctor.totalCommissionPaid}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Amount</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-500">PKR {pendingAmount}</div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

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
                    <TableHead>Invoice ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Commission Earned</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {doctor.patients.map((patient, index) => (
                    <TableRow key={index}>
                      <TableCell>{patient.name}</TableCell>
                      <TableCell>{patient.invoiceId}</TableCell>
                      <TableCell>{patient.date}</TableCell>
                      <TableCell>PKR {patient.commissionEarned}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments">
          <Card>
            <CardHeader>
              <CardTitle>Commission Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payment ID</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Amount Paid</TableHead>
                    <TableHead>Payment Method</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {doctor.payments?.map((payment, index) => (
                    <TableRow key={index}>
                      <TableCell>{payment.paymentId}</TableCell>
                      <TableCell>{payment.date}</TableCell>
                      <TableCell>PKR {payment.amount}</TableCell>
                      <TableCell>{payment.paymentMethod}</TableCell>
                      <TableCell>{payment.notes || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
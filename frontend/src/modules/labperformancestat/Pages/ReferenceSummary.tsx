import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Calendar } from "lucide-react";
import dayjs from "dayjs";

export default function ReferenceSummary() {
  const [data, setData] = useState([]);

  useEffect(() => {
    // Fetch your grouped reference IDs here
    // e.g. GET /api/reference-ids?groupBy=month
    setData([
      { month: "October 2025", count: 182, uniquePatients: 140 },
      { month: "September 2025", count: 210, uniquePatients: 155 },
    ]);
  }, []);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" /> Monthly Reference IDs Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-center">Total Reference IDs</TableHead>
                <TableHead className="text-center">Unique Patients</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row, i) => (
                <TableRow key={i}>
                  <TableCell>{row.month}</TableCell>
                  <TableCell className="text-center font-semibold">{row.count}</TableCell>
                  <TableCell className="text-center">{row.uniquePatients}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreVertical } from "lucide-react";
import { AddResultDialog } from "./AddResultDialog";
import { format } from "date-fns";

interface TestResult {
  id: string;
  patientName: string;
  testName: string;
  visitDate: string;
  status: "pending" | "completed";
}

export function TestResultsList() {
  const [selectedTest, setSelectedTest] = useState<TestResult | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // This is mock data - replace with actual API call
  const testResults: TestResult[] = [
    {
      id: "1",
      patientName: "John Doe",
      testName: "Blood Sugar",
      visitDate: "2025-04-24",
      status: "pending"
    },
    {
      id: "2",
      patientName: "Jane Smith",
      testName: "Complete Blood Count",
      visitDate: "2025-04-24",
      status: "pending"
    }
  ];

  const handleAddResult = (test: TestResult) => {
    setSelectedTest(test);
    setIsDialogOpen(true);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Test Results Management</h2>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patient Name</TableHead>
              <TableHead>Test Name</TableHead>
              <TableHead>Visit Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {testResults.map((test) => (
              <TableRow key={test.id}>
                <TableCell className="font-medium">{test.patientName}</TableCell>
                <TableCell>{test.testName}</TableCell>
                <TableCell>{format(new Date(test.visitDate), 'PP')}</TableCell>
                <TableCell>
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    test.status === 'completed'
                      ? 'bg-green-100 text-green-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {test.status.charAt(0).toUpperCase() + test.status.slice(1)}
                  </span>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleAddResult(test)}>
                        Add Result
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AddResultDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        test={selectedTest}
        onSave={async (resultData) => {
          // This will be implemented when backend is connected
          console.log("Saving result:", resultData);
          setIsDialogOpen(false);
        }}
      />
    </div>
  );
}
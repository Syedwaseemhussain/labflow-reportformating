// ✅ Patched: TestManagement now shows patient-assigned tests (PatientTests)
import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileText, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {apiClient} from "@/lib/api";
import {AddResultDialog} from "@/components/test-results/AddResultDialog";
//import TestResultsList from "@/components/test-results/TestResultsList";


export default function TestManagement() {

  const [assignedTests, setAssignedTests] = useState([]);
  const { token, user } = useAuth();
  const [selectedTest, setSelectedTest] = useState<any>(null);
  const [isAddDialogOpen, setAddDialogOpen] = useState(false);

     console.log("🧩 TestManagement component mounted");
        console.log("👤 User info", user);
        console.log("🔑 Token", token);


  useEffect(() => {
    if (!user?.labId || !token) return;

    apiClient
      .get(`/patient-test/by-lab?labId=${user.labId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((res) => {
        console.log("✅ Patient Tests", res.data);
        setAssignedTests(res.data);
      })
      .catch((err) => {
        console.error("❌ Failed to fetch tests", err);
      });
  }, [user?.labId, token]);



  const formatDate = (date: string) => new Date(date).toLocaleDateString();

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-bold text-3xl">Assigned Tests</h1>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Test</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Visit Date</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="w-[50px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assignedTests.map((test: any) => (
              <TableRow key={test._id}>
                <TableCell>{test.test?.testName || "—"}</TableCell>
                <TableCell>
                  <div>
                    <div>{test.patient?.fullName || "—"}</div>
                    <div className="text-xs text-muted-foreground">{test.patient?.regNumber || "—"}</div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">
                    {test.status || "—"}
                  </Badge>
                </TableCell>
                <TableCell>{test.visitDate ? formatDate(test.visitDate) : "—"}</TableCell>
                <TableCell className="text-right">${test.price?.toFixed(2)}</TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem
                        onClick={() => {
                          setSelectedTest(test);
                          setAddDialogOpen(true);
                        }}
                      >
                        ➕ Add Result
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <FileText className="mr-2 h-4 w-4" /> View Report
                      </DropdownMenuItem>
                      <DropdownMenuItem>Delete</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ✅ Dialog + List here inside main div */}
      {selectedTest && (
        <>
          <AddResultDialog
            open={isAddDialogOpen}
            onClose={() => setAddDialogOpen(false)}
            test={selectedTest}
          />
          <div className="mt-6">
            <h2 className="text-lg font-semibold mb-2">Previous Results</h2>
            <TestResultsList test={selectedTest} />
          </div>
        </>
      )}
    </div>
  );

}

/*import { useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileText, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AddResultDialog } from "@labs/components/test-results/AddResultDialog";
import TestResultsList from "@labs/components/test-results/TestResultsList";
import { useFilteredData } from "@/hooks/useFilteredData";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import dayjs from "dayjs";

export default function TestManagement() {
  const { token, user } = useAuth();

  const [rangeOption, setRangeOption] = useState("today");
  const [startDate, setStartDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [endDate, setEndDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [refreshKey, setRefreshKey] = useState(0); // ✅ for background revalidation

  const { data: assignedTests = [], loading } = useFilteredData("/patient-test/by-lab", {
    labId: user?.labId,
    startDate,
    endDate,
    refreshKey,
  });

  const [selectedTest, setSelectedTest] = useState<any>(null);
  const [isAddDialogOpen, setAddDialogOpen] = useState(false);
  const [localTests, setLocalTests] = useState<any[]>([]);


  // Sync local state on fetch
  useEffect(() => {
    setLocalTests(assignedTests);
  }, [assignedTests]);

  const formatDate = (date: string) => new Date(date).toLocaleDateString();

  const updateTestStatus = useCallback((id: string, status: string) => {
    setLocalTests(prev =>
      prev.map(test => test._id === id ? { ...test, status } : test)
    );
    setTimeout(() => setRefreshKey(k => k + 1), 800); // 🔁 gentle revalidation
  }, []);

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-4">
        <h1 className="font-bold text-3xl">Assigned Tests</h1>
      </div>

      <DateRangeFilterBar
        rangeOption={rangeOption}
        setRangeOption={setRangeOption}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
      />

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
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center">Loading...</TableCell>
              </TableRow>
            ) : localTests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">No tests found for selected range.</TableCell>
              </TableRow>
            ) : (
              localTests.map((test: any) => (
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
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {selectedTest && (
        <>
          <AddResultDialog
            open={isAddDialogOpen}
            onClose={() => {
              setAddDialogOpen(false);
              setSelectedTest(null);
              setRefreshKey(k => k + 1); // ✅ refresh on close
            }}
            test={selectedTest}
            onResultSubmit={(status) => {
              updateTestStatus(selectedTest._id, status); // ✅ optional update hook
            }}
          />
          <div className="mt-6">
            <h2 className="text-lg font-semibold mb-2">Previous Results</h2>
            <TestResultsList test={selectedTest} />
          </div>
        </>
      )}
    </div>
  );
}*/

import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { ResultEntryForm } from "@/components/lab/ResultEntryForm"; // Pathology Form
import { RadiologyResultEntryForm } from "@/components/lab/RadiologyResultEntryForm"; // Radiology Form
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function Tests() {
  const { toast } = useToast();
  const [tests, setTests] = useState<any[]>([]);
  const [selectedTest, setSelectedTest] = useState<any>(null);
  const [isDialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    setTests([
      { _id: "6604e4cf8ba96e12345678a1", testType: "pathology", name: "CBC", patientName: "Ali Musa", visitDate: "2025-04-27", status: "pending", price: 1800 },
      { _id: "6604e4cf8ba96e22345678b2", testType: "radiology", name: "Pelvic USG", patientName: "Syed Asharab Ali", visitDate: "2025-04-27", status: "pending", price: 2200 },
    ]);
  }, []);

  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString();

  const handleStartProcessing = (testId: string) => {
    setTests(prev => prev.map(t => t._id === testId ? { ...t, status: "in-progress" } : t));
    toast({ title: "Processing Started" });
  };

  const handleCompleteProcessing = (test: any) => {
    setTests(prev => prev.map(t => t._id === test._id ? { ...t, status: "completed" } : t));
    setSelectedTest(test);
    setDialogOpen(true);
    toast({ title: "Test marked as completed. Enter result." });
  };

  const handleSaveResult = (data: any) => {
    console.log("Saving result for Test ID:", selectedTest._id, "Data:", data);
    toast({ title: "Result Saved", description: "Test result saved successfully." });
    setDialogOpen(false);
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Test Management</h1>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Test ID</TableHead>
              <TableHead>Test</TableHead>
              <TableHead>Patient</TableHead>
              <TableHead>Visit Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {tests.map((test) => (
              <TableRow key={test._id}>
                <TableCell className="font-mono text-xs">
                  {test._id ? `Test-${test._id.slice(0, 6)}` : "—"}
                </TableCell>
                <TableCell>{test.name}</TableCell>
                <TableCell>{test.patientName}</TableCell>
                <TableCell>{formatDate(test.visitDate)}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={
                    test.status === "completed" ? "bg-green-100 text-green-800 border-green-200" :
                    test.status === "in-progress" ? "bg-blue-100 text-blue-800 border-blue-200" :
                    "bg-yellow-100 text-yellow-800 border-yellow-200"
                  }>
                    {test.status}
                  </Badge>
                </TableCell>
                <TableCell className="space-x-2">
                  {test.status === "pending" && (
                    <Button key={`${test._id}-start`} size="sm" onClick={() => handleStartProcessing(test._id)}>
                      Start Processing
                    </Button>
                  )}
                  {test.status === "in-progress" && (
                    <Button key={`${test._id}-complete`} size="sm" onClick={() => handleCompleteProcessing(test)}>
                      Complete
                    </Button>
                  )}
                  {test.status === "completed" && (
                    <>
                      <Button key={`${test._id}-view`} size="sm" variant="secondary" onClick={() => {
                        setSelectedTest(test);
                        setDialogOpen(true);
                      }}>
                        View Entry
                      </Button>
                      <Button key={`${test._id}-generate`} size="sm" variant="outline">
                        Generate Report
                      </Button>
                    </>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ✅ Scrollable Dialog for Result Entry */}
      <Dialog open={isDialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Enter Test Results</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {selectedTest && selectedTest.testType === "pathology" && (
              <ResultEntryForm testId={selectedTest._id} onSave={handleSaveResult} />
            )}
            {selectedTest && selectedTest.testType === "radiology" && (
              <RadiologyResultEntryForm testId={selectedTest._id} onSave={handleSaveResult} />
            )}
          </div>

        </DialogContent>
      </Dialog>

    </div>
  );
}
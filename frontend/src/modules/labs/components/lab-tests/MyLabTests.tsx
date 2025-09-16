"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Trash, Search } from "lucide-react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableCell,
  TableHead,
} from "@/components/ui/table";
import { AddEditTestDialog } from "./AddEditTestDialog";
import { useToast } from "@/components/ui/use-toast";
import ReferenceRangeEditor from "@/components/lab-tests/ReferenceRangeEditor";
import { getLabId } from "@/lib/getLabId";
import { apiClient } from "@/lib/api";
import { useLabFormat } from "@/hooks/useLabFormat";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { TooltipWrapper } from "@/components/ui/tooltip";




interface Test {
  _id: string;
  testName: string;
  testCategory: string;
  testType: string;
  price: number;
  timeRequired?: string;
  isActive: boolean;
  parameters?: {
    name: string;
    unit: string;
    minValue?: number;
    maxValue?: number;
    gender?: string;
  }[];
}

export default function MyLabTests() {
  const { toast } = useToast();
  const [tests, setTests] = useState<Test[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [openDialog, setOpenDialog] = useState(false);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [parameters, setParameters] = useState<Test["parameters"]>([]);
  const labId = getLabId();
  const [labDepartments, setLabDepartments] = useState<string[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const { formatCurrency } = useLabFormat();


  const fetchTests = async () => {
    try {
      const token = localStorage.getItem("labflow_token");
      const res = await apiClient.get("/lab-tests", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTests(
        (res.data || []).map((t) => ({
          ...t,
          testType: t.testType || t.domain || "-",
        }))
      );
    } catch (err: any) {
      console.error(err);
      toast({ title: "Failed to fetch lab tests.", variant: "destructive" });
    }
  };

  useEffect(() => {
    fetchTests();
  }, []);

  const filteredTests = tests
    .filter((test) =>
      test.testName.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => a.testName.localeCompare(b.testName));

  const handleEdit = (test: Test) => {
    setEditingTest(test);
    setParameters(test.parameters || []);
    setOpenDialog(true);
  };

  const handleDelete = async (id: string) => {
    const confirm = window.confirm("Are you sure you want to delete this test?");
    if (!confirm) return;

    try {
      const token = localStorage.getItem("labflow_token");
      await apiClient.delete(`/lab-tests/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({ title: "Test deleted successfully." });
      fetchTests();
    } catch (err: any) {
      toast({
        title: "Failed to delete test",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const handleToggleStatus = async (test: Test) => {
    try {
      const token = localStorage.getItem("labflow_token");

      if (!test.price || !test.timeRequired) {
        if (!test.isActive) {
          toast({
            title: "Cannot activate test",
            description: "Please set price and time before activating.",
            variant: "destructive",
          });
          return;
        }
      }

      await apiClient.patch(
        `/lab-tests/${test._id}`,
        {
          isActive: !test.isActive,
          price: test.price ?? 0,
          timeRequired: test.timeRequired ?? "",
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      toast({
        title: `Marked as ${!test.isActive ? "Active" : "Inactive"}`,
      });

      fetchTests();
    } catch (err: any) {
      toast({
        title: "Status update failed",
        description: err?.response?.data?.message || "Unexpected error.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="w-full animate-fade-in max-w-screen-xl mx-auto px-4 sm:px-6 md:px-8">
      <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold">My Lab Tests</h1>

          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">Total Tests</span>
            <Badge variant="outline" className="bg-primary/10 text-primary px-3 py-1 text-sm">
              {tests.length}
            </Badge>
          </div>
        </div>
        <IfHasPermission permission="add_test">
          <Button
            onClick={() => {
              setEditingTest(null); // ✅ clear edit mode
              setParameters([]); // ✅ clear ref ranges
              setOpenDialog(true);
            }}
            className="text-sm sm:text-base px-3 sm:px-4 py-2"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add New Test
          </Button>
        </IfHasPermission>
      </div>

      <div className="relative w-full sm:w-64 mb-4">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search tests..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {filteredTests.length === 0 ? (
        <p className="text-center text-muted-foreground">No tests found.</p>
      ) : (
        <div className="rounded-md border overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow>
                <TableHead>Test Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Turnaround Time</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTests.map((test) => (
                <TableRow key={test._id} >
                  <TableCell>{test.testName}</TableCell>
                  <TableCell>
                    {typeof test.testCategory === "string"
                      ? test.testCategory
                      : (test.testCategory?.name || test.testCategory?.id || "-")}
                  </TableCell>


                  <TableCell>{test.testType || test.domain || "-"}</TableCell>
                  <TableCell>
                    {typeof test.price === "number"
                      ? formatCurrency(test.price)
                      : "-"}
                  </TableCell>
                  <TableCell>{test.timeRequired ?? "-"}</TableCell>
                  <TableCell style={{ overflow: "visible" }}>

                    <div className="flex items-center gap-2" style={{ overflow: "visible" }}>
                      <IfHasPermission permission="toggle_test_status">
                        <span className="text-sm text-muted-foreground">
                          {test.isActive ? "Active" : "Inactive"}
                        </span>
                        {!test.isActive && (!test.price || !test.timeRequired) ? (
                          <TooltipWrapper tooltip="Please edit this test and fill Price + Time Required first">
                            <span>
                              <Switch
                                checked={test.isActive}
                                onCheckedChange={() => handleToggleStatus(test)}
                                disabled
                                className="data-[state=checked]:bg-sky-500"
                              />
                            </span>
                          </TooltipWrapper>
                        ) : (
                          <Switch
                            checked={test.isActive}
                            onCheckedChange={() => handleToggleStatus(test)}
                            className="data-[state=checked]:bg-sky-500"
                          />
                        )}

                      </IfHasPermission>
                    </div>


                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <IfHasPermission permission="edit_test">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleEdit(test)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </IfHasPermission>

                    <IfHasPermission permission="delete_test">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(test._id)}
                      >
                        <Trash className="h-4 w-4 text-destructive" />
                      </Button>
                    </IfHasPermission>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <AddEditTestDialog
        open={openDialog}
        onOpenChange={(isOpen) => {
          setOpenDialog(isOpen);
          if (!isOpen) {
            setEditingTest(null);   // ✅ very important for reset
            setParameters([]);      // ✅ also clear range
          }
        }}
        fetchTests={fetchTests}
        editingTest={editingTest}
        parameters={parameters}
        setParameters={setParameters}
      />
    </div>
  );
}

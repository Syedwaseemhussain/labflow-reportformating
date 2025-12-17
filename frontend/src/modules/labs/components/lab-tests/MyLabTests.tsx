"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Loader2,
  TestTube,
  Microscope,
  Droplet,
  Heart,
  Brain,
  Eye,
  Activity,
  BarChart3,
  Plus,
  Edit,
  Trash,
  Search,
  Skull,
  Apple,
  Stethoscope,
  Syringe,
  Pill,
  FlaskConical,
  Dna,
  Biohazard,
  PlusCircle
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableCell,
  TableHead,
} from "@/components/ui/table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { AddEditTestDialog } from "./AddEditTestDialog";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { getLabId } from "@/lib/getLabId";
import { apiClient } from "@/lib/api";
import { useLabFormat } from "@/hooks/useLabFormat";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import Pagination from "@/components/Pagination";
import TestTypeDistribution from "./TestTypeDistribution";



// ✅ Debounce hook
function useDebounce<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debounced;
}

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

interface Props {
  onTestsLoaded?: (tests: Test[]) => void;
}

// 🔹 Stats + Table merged
export default function MyLabTests({ onTestsLoaded }: Props) {
  const { token } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLabFormat();
  const labId = getLabId();

  const [tests, setTests] = useState<Test[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  const [openDialog, setOpenDialog] = useState(false);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [parameters, setParameters] = useState<Test["parameters"]>([]);

  // ✅ Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);

  // ✅ Stats
  const [stats, setStats] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);

  const fetchTests = useCallback(async () => {
    try {
      const res = await apiClient.get("/lab-tests", {
        params: {
          page,
          limit: pageSize,  // ✅ LIMIT PARAMETER ADD KAREIN
          search: debouncedSearch
        },
        headers: { Authorization: `Bearer ${token}` },
      });

      // ✅ PROPERLY SET DATA AUR TOTAL
      const data = res.data?.data || [];
      setTests(data);
      setTotal(res.data?.pagination?.total || res.data?.total || 0);

      onTestsLoaded?.(
        data.filter(t => t.isActive).map(t => ({
          _id: t._id,
          testName: t.testName,
          price: t.price,
        }))
      );


    } catch (err: any) {
      console.error(err);
      toast({ title: "Failed to fetch lab tests.", variant: "destructive" });
    }
  }, [page, pageSize, debouncedSearch, token]);

  const fetchStats = useCallback(async () => {
    try {
      setLoadingStats(true);
      const res = await apiClient.get("/lab-tests/stats", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats(res.data || []);
    } catch (err) {
      console.error("❌ Failed to fetch stats", err);
      setStats([]);
    } finally {
      setLoadingStats(false);
    }
  }, [token]);

  useEffect(() => {
    fetchTests();
    fetchStats();
  }, [fetchTests, fetchStats]);

  const handleEdit = (test: Test) => {
    setEditingTest(test);
    setParameters(test.parameters || []);
    setOpenDialog(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this test?")) return;
    try {
      await apiClient.delete(`/lab-tests/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({ title: "Test deleted successfully." });
      fetchTests();
      fetchStats();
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
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast({ title: `Marked as ${!test.isActive ? "Active" : "Inactive"}` });
      fetchTests();
      fetchStats();
    } catch (err: any) {
      toast({
        title: "Status update failed",
        description: err?.response?.data?.message || "Unexpected error.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="w-full animate-fade-in max-w-screen-xl ">
      {/* Test Categories & Distribution */}
      <TestTypeDistribution stats={stats} loading={loadingStats} showStatusCards />

      {/* 🔹 Search + Add Button Row */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tests..."
            value={searchQuery}
            onChange={(e) => {
              setPage(1);
              setSearchQuery(e.target.value);
            }}
            className="pl-10"
          />
        </div>

        <IfHasPermission permission="add_test">
          <Button
            onClick={() => {
              setEditingTest(null);
              setParameters([]);
              setOpenDialog(true);
            }}
            className="text-sm sm:text-base px-3 sm:px-4 py-2"
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Add New Test
          </Button>
        </IfHasPermission>
      </div>

      {/* Table */}
      {tests.length === 0 ? (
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
              {tests.map((test) => (
                <TableRow key={test._id}>
                  <TableCell>{test.testName}</TableCell>
                  <TableCell>{test.testCategory || "-"}</TableCell>
                  <TableCell>{test.testType || "-"}</TableCell>
                  <TableCell>{typeof test.price === "number" ? formatCurrency(test.price) : "-"}</TableCell>
                  <TableCell>{test.timeRequired ?? "-"}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <IfHasPermission permission="toggle_test_status">
                        <span className="text-sm text-muted-foreground">
                          {test.isActive ? "Active" : "Inactive"}
                        </span>
                        <Switch
                          checked={test.isActive}
                          onCheckedChange={() => handleToggleStatus(test)}
                          className="data-[state=checked]:bg-sky-500"
                        />
                      </IfHasPermission>
                    </div>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <IfHasPermission permission="edit_test">
                      <Button size="icon" variant="ghost" onClick={() => handleEdit(test)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                    </IfHasPermission>
                    <IfHasPermission permission="delete_test">
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(test._id)}>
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

      {/* ✅ PAGINATION - ONLY SHOW IF TOTAL > 0 */}
      {total > 0 && (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          pageSizeOptions={[20, 50, 75, 100]}
        />
      )}

      {/* Dialog */}
      <AddEditTestDialog
        open={openDialog}
        onOpenChange={(isOpen) => {
          setOpenDialog(isOpen);
          if (!isOpen) {
            setEditingTest(null);
            setParameters([]);
          }
        }}
        fetchTests={() => {
          fetchTests();
          fetchStats();
        }}
        editingTest={editingTest}
        parameters={parameters}
        setParameters={setParameters}
      />
    </div>
  );
}
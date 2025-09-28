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
  Biohazard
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
import { Pagination } from "@mui/material";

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

// 🔹 Stats + Table merged
export default function MyLabTests() {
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
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 1,
  });

  // ✅ Stats
  const [stats, setStats] = useState<any[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);

  const fetchTests = useCallback(async () => {
    try {
      const res = await apiClient.get("/lab-tests", {
        params: { page, limit, search: debouncedSearch },
        headers: { Authorization: `Bearer ${token}` },
      });
      setTests(res.data?.data || []);
      setPagination(res.data?.pagination || pagination);
    } catch (err: any) {
      console.error(err);
      toast({ title: "Failed to fetch lab tests.", variant: "destructive" });
    }
  }, [page, limit, debouncedSearch, token]);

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

  // 🔹 Summary from stats
  const totalTests = stats.reduce((sum, t) => sum + t.total, 0);
  const activeTests = stats.reduce((sum, t) => sum + t.active, 0);
  const inactiveTests = stats.reduce((sum, t) => sum + t.inactive, 0);
  const categories = stats.length;


  const getTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case "hematology": return <Droplet className="h-5 w-5 text-red-500" />;
      case "biochemistry": return <TestTube className="h-5 w-5 text-blue-500" />;
      case "microbiology": return <Microscope className="h-5 w-5 text-purple-500" />;
      case "immunology":
      case "serology": return <Activity className="h-5 w-5 text-green-500" />;
      case "molecular biology": return <FlaskConical  className="h-5 w-5 text-pink-500" />; // DNA icon substitute (Lucide me `dna` ni h, `activity` use bhi kar sakte)
      case "histopathology":
      case "cytology": return <Eye className="h-5 w-5 text-indigo-500" />;
      case "cardiology": return <Heart className="h-5 w-5 text-pink-500" />;
      case "endocrinology": return <Brain className="h-5 w-5 text-orange-500" />;
      case "oncology": return <Activity className="h-5 w-5 text-red-600" />;
      case "toxicology": return <Skull className="h-5 w-5 text-gray-600" />;
      case "urinalysis": return <Droplet className="h-5 w-5 text-yellow-500" />;
      case "blood banking": return <Droplet className="h-5 w-5 text-rose-600" />;
      case "virology": return <Biohazard  className="h-5 w-5 text-red-500" />;
      case "gynecology": return <Stethoscope className="h-5 w-5 text-pink-400" />; // substitute
      case "nutrition": return <Apple className="h-5 w-5 text-green-600" />; // substitute (Lucide ka food related icon)
      case "diabetology": return <Syringe className="h-5 w-5 text-blue-600" />; // sugar testing theme
      case "hormone assay": return <FlaskConical className="h-5 w-5 text-orange-600" />;
      case "therapeutic drug monitoring": return <Pill className="h-5 w-5 text-indigo-600" />;
      case "toxicology": return <Skull className="h-5 w-5 text-gray-700" />;
      default: return <TestTube className="h-5 w-5 text-gray-500" />;
    }
  };



return (
  <div className="w-full animate-fade-in max-w-screen-xl mx-auto px-4 sm:px-6 md:px-8">
    {/* Stats Dashboard */}
    <Card className="mb-6">
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 w-full">
          {/* Left Section (Title + Description) */}
          <div>
            <CardTitle className="flex items-center gap-2">
              <TestTube className="h-5 w-5" />
              Test Types Distribution
            </CardTitle>
            <CardDescription>Overview of tests in your lab</CardDescription>
          </div>

          {/* Right Section (Search + Add Button) */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            {/* Search */}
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

            {/* Add Button */}
            <IfHasPermission permission="add_test">
              <Button
                onClick={() => {
                  setEditingTest(null);
                  setParameters([]);
                  setOpenDialog(true);
                }}
                className="text-sm sm:text-base px-3 sm:px-4 py-2"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add New Test
              </Button>
            </IfHasPermission>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {loadingStats ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Loading test stats...</span>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{totalTests}</div>
                <div className="text-sm text-blue-600">Total Tests</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{activeTests}</div>
                <div className="text-sm text-green-600">Active Tests</div>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <div className="text-2xl font-bold text-red-600">{inactiveTests}</div>
                <div className="text-sm text-red-600">Inactive Tests</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{categories}</div>
                <div className="text-sm text-purple-600">Categories</div>
              </div>
            </div>

            {/* Distribution Chips */}
            <div className="flex flex-wrap gap-2">
              {stats
                .sort((a, b) => b.total - a.total)
                .map((item) => (
                  <div
                    key={item.category}
                    className="flex items-center gap-2 bg-gray-50 px-3 py-2 rounded-full"
                  >
                    {getTypeIcon(item.category)}
                    <span className="text-sm font-medium capitalize">{item.category}</span>
                    <span className="bg-white px-2 py-1 rounded-full text-xs font-bold">
                      {item.total}
                    </span>
                    <span className="text-xs text-gray-500">({item.percentage}%)</span>
                  </div>
                ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>


    {/* Table Section */}
    {/* <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-bold">My Lab Tests</h1>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">Total Tests</span>
            <Badge variant="outline" className="bg-primary/10 text-primary px-3 py-1 text-sm">
              {pagination.total}
            </Badge>
          </div>
        </div>
        
      </div> */}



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

    {/* Pagination */}
    <div className="flex justify-center mt-4">
      <Pagination count={pagination.pages} page={page} onChange={(e, value) => setPage(value)} color="primary" />
    </div>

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

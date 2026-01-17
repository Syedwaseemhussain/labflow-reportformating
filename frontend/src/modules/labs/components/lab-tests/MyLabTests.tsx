"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Loader2, Edit, Trash, Search, PlusCircle, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Table, TableHeader, TableBody, TableRow, TableCell, TableHead,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AddEditTestDialog } from "./AddEditTestDialog";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { getLabId } from "@/lib/getLabId";
import { apiClient } from "@/lib/api";
import { useLabFormat } from "@/hooks/useLabFormat";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import Pagination from "@/components/Pagination";
import TestTypeDistribution from "./TestTypeDistribution";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import ExportTestsDialog from "./ExportTestsDialog";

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

export default function MyLabTests({ onTestsLoaded }: Props) {
  const { token } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLabFormat();

  const [allTests, setAllTests] = useState<Test[]>([]); // ✅ All fetched tests
  const [filteredTests, setFilteredTests] = useState<Test[]>([]); // ✅ Filtered results
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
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
  const [loadingTests, setLoadingTests] = useState(false);

  const [quickActivateTest, setQuickActivateTest] = useState<Test | null>(null);
  const [quickPrice, setQuickPrice] = useState<number | "">("");
  const [quickTime, setQuickTime] = useState("");
  const [savingQuickActivate, setSavingQuickActivate] = useState(false);

  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [selectedExportTests, setSelectedExportTests] = useState<Test[]>([]);
  const [exportLoading, setExportLoading] = useState(false);

  // ✅ Extract categories from ALL tests (not filtered)
  const categories = useMemo(() => {
    const categoryCounts: Record<string, number> = {};

    allTests.forEach(test => {
      const cat = test.testCategory || "Uncategorized";
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });

    return Object.entries(categoryCounts)
      .sort(([, countA], [, countB]) => countB - countA) // 🔥 MOST USED FIRST
      .map(([category]) => category);
  }, [allTests]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuickActivateTest(null);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);


  const fetchTests = useCallback(async () => {
    setLoadingTests(true);
    try {
      const res = await apiClient.get("/lab-tests", {
        params: {
          page: 1, // ✅ Always fetch first page for all data
          limit: 1000, // ✅ Fetch all tests at once
          search: "", // ✅ Empty search to get all
        },
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = res.data?.data || [];
      setAllTests(data);

      // Call onTestsLoaded with active tests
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
    } finally {
      setLoadingTests(false);
    }
  }, [token]);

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

  // ✅ CLIENT-SIDE FILTERING
  useEffect(() => {
    let result = allTests;

    // 1. Apply category filter
    if (selectedCategory) {
      result = result.filter(test => test.testCategory === selectedCategory);
    }

    // 2. Apply search filter
    if (debouncedSearch) {
      result = result.filter(test =>
        test.testName.toLowerCase().includes(debouncedSearch.toLowerCase())
      );
    }

    // 3. Apply pagination
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    setFilteredTests(result.slice(start, end));

    // Update total for pagination
    setTotal(result.length);

  }, [allTests, selectedCategory, debouncedSearch, page, pageSize]);

  useEffect(() => {
    const loadData = async () => {
      await Promise.all([fetchTests(), fetchStats()]);
    };
    loadData();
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
      fetchTests(); // ✅ Refetch all tests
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
    if (!test.isActive && (!test.price || !test.timeRequired)) {
      setQuickActivateTest(test);
      setQuickPrice(test.price || "");
      setQuickTime(test.timeRequired || "");
      return;
    }

    // Normal toggle (already valid)
    await updateStatus(test, !test.isActive);
  };

  const updateStatus = async (test: Test, isActive: boolean) => {
    await apiClient.patch(`/lab-tests/${test._id}`, {
      isActive,
      price: test.price,
      timeRequired: test.timeRequired,
    });
    fetchTests();
    fetchStats();
  };



  const clearFilters = () => {
    setSelectedCategory(null);
    setSearchQuery("");
    setPage(1);
  };

  const TestRow = ({ test }: { test: Test }) => (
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
  );

  return (
    <div className="w-full animate-fade-in max-w-screen-xl">
      <TestTypeDistribution stats={stats} loading={loadingStats} showStatusCards />

      {/* 🔹 Filters Section */}
      <div className="flex flex-col gap-4 mb-5">
        {/* Search and Add Button */}
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tests by name..."
              value={searchQuery}
              onChange={(e) => {
                setPage(1);
                setSearchQuery(e.target.value);
              }}
              className="pl-10 w-full"
            />
          </div>

          <IfHasPermission permission="add_test">
            <Button
              onClick={() => {
                setEditingTest(null);
                setParameters([]);
                setOpenDialog(true);
              }}
              className="whitespace-nowrap"
            >
              <PlusCircle className="mr-2 h-4 w-4" />
              Add New Test
            </Button>
          </IfHasPermission>

          <IfHasPermission permission="export_tests">
            <Button
              variant="outline"
              onClick={() => setExportDialogOpen(true)}
              className="whitespace-nowrap"
            >
              <Download className="mr-2 h-4 w-4" />
              Export Tests
            </Button>
          </IfHasPermission>
        </div>

        {/* Category Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground mr-1">Filter by category:</span>

          <Button
            variant={!selectedCategory ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setSelectedCategory(null);
              setPage(1);
            }}
          >
            All
          </Button>

          {categories.slice(0, 5).map(cat => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setSelectedCategory(cat);
                setPage(1);
              }}
            >
              {cat}
            </Button>
          ))}

          {categories.length > 5 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  More <ChevronDown className="ml-1 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="max-h-64 overflow-y-auto">
                {categories.slice(5).map(cat => (
                  <DropdownMenuItem
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setPage(1);
                    }}
                    className="cursor-pointer"
                  >
                    {cat}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Clear Filters Button */}
          {(selectedCategory || searchQuery) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground"
            >
              Clear Filters
            </Button>
          )}
        </div>

        {/* Active Filters Indicator */}
        {(selectedCategory || searchQuery) && (
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium">Active filters:</span>
            {selectedCategory && (
              <span className="inline-flex items-center px-2 py-1 rounded-md bg-blue-100 text-blue-800 text-xs">
                Category: {selectedCategory}
                <button
                  onClick={() => {
                    setSelectedCategory(null);
                    setPage(1);
                  }}
                  className="ml-1 hover:text-blue-900"
                >
                  ×
                </button>
              </span>
            )}
            {searchQuery && (
              <span className="inline-flex items-center px-2 py-1 rounded-md bg-gray-100 text-gray-800 text-xs">
                Search: "{searchQuery}"
                <button
                  onClick={() => setSearchQuery("")}
                  className="ml-1 hover:text-gray-900"
                >
                  ×
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Results Count */}
      {!loadingTests && (
        <p className="text-sm text-muted-foreground mb-4">
          Showing <b>{filteredTests.length}</b> of <b>{total}</b> tests
          {selectedCategory && ` in "${selectedCategory}"`}
        </p>
      )}

      {/* Table */}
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
            {loadingTests ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto" />
                  <p className="mt-2">Loading tests...</p>
                </TableCell>
              </TableRow>
            ) : filteredTests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  {selectedCategory || searchQuery ? (
                    <div className="space-y-2">
                      <p>No tests found with the current filters.</p>
                      <Button variant="outline" size="sm" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    </div>
                  ) : (
                    "No tests found. Add your first test!"
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filteredTests.map((test) => <TestRow key={test._id} test={test} />)
            )}
          </TableBody>
        </Table>
      </div>

      {/* ✅ PAGINATION */}
      {total > 0 && (
        <div className="mt-6">
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[20, 50, 75, 100]}
          />
        </div>
      )}

      {/* Toggle Active test */}

      {quickActivateTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 dark:bg-black/70">
          <div className="w-full max-w-md rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 p-6 space-y-4 shadow-xl">

            {/* Title */}
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Activate Test
            </h3>

            <p className="text-sm text-gray-600 dark:text-gray-400">
              {quickActivateTest.testName}
            </p>

            {/* Price */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Price
              </label>
              <Input
                autoFocus
                type="number"
                placeholder="Enter price"
                value={quickPrice}
                onChange={(e) => setQuickPrice(Number(e.target.value))}
              />
            </div>

            {/* Time */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Turnaround Time
              </label>
              <Input
                placeholder="e.g. 24 hours"
                value={quickTime}
                onChange={(e) => setQuickTime(e.target.value)}
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-3">
              <Button
                variant="ghost"
                onClick={() => setQuickActivateTest(null)}
              >
                Cancel
              </Button>

              <Button
                disabled={!quickPrice || !quickTime || savingQuickActivate}
                onClick={async () => {
                  try {
                    setSavingQuickActivate(true);
                    await apiClient.patch(`/lab-tests/${quickActivateTest._id}`, {
                      isActive: true,
                      price: quickPrice,
                      timeRequired: quickTime,
                    });
                    toast({ title: "Test activated successfully" });
                    setQuickActivateTest(null);
                    fetchTests();
                    fetchStats();
                  } catch {
                    toast({
                      title: "Failed to activate test",
                      variant: "destructive",
                    });
                  } finally {
                    setSavingQuickActivate(false);
                  }
                }}
              >
                {savingQuickActivate ? "Saving..." : "Save & Activate"}
              </Button>
            </div>
          </div>
        </div>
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

      <ExportTestsDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        tests={allTests}
        formatCurrency={formatCurrency}
      />
    </div>
  );
}
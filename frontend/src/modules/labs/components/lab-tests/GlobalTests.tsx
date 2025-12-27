import React, { useEffect, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { apiClient } from "@/lib/api";
import { toast } from "@/components/ui/use-toast";
import { Pagination } from "@mui/material";
import { AlertTriangle, ChevronDown, Info } from "lucide-react"; // icon for banner
import TestTypeDistribution from "./TestTypeDistribution";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";


interface GlobalTest {
  _id: string;
  testName: string;
  testCategory: string;
  testType: string;
  parameters?: {
    name: string;
    unit: string;
    normalRange: string;
  }[];
}

export default function GlobalTests() {
  const [allTests, setAllTests] = useState<GlobalTest[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [importedIds, setImportedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isBulkImporting, setIsBulkImporting] = useState(false);

  // Popular categories ke liye quick filter
  const availableCategories = useMemo(() => {
    // Count occurrences of each category
    const categoryCounts: Record<string, number> = {};

    allTests.forEach(test => {
      const cat = test.testCategory || "Uncategorized";
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });

    // Sort by count (descending), then by name
    return Object.entries(categoryCounts)
      .sort(([catA, countA], [catB, countB]) => {
        // First by count (higher first)
        if (countB !== countA) return countB - countA;
        // If same count, then alphabetically
        return catA.localeCompare(catB);
      })
      .map(([category]) => category);
  }, [allTests]);

  const isSelected = (id: string) => selectedIds.includes(id);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(x => x !== id)
        : [...prev, id]
    );
  };

  // Pagination
  const [page, setPage] = useState(1);
  const limit = 10;

  useEffect(() => {
    setSelectedIds([]);
  }, [page, searchQuery, selectedCategory]);

  useEffect(() => {
    const fetchAll = async () => {
      setIsLoading(true);
      try {
        const [globalRes, importedRes] = await Promise.all([
          apiClient.get("/global-tests", { params: { page: 1, limit: 1000 } }),
          apiClient.get("/lab-tests/imported-global-ids"),
        ]);

        const { data } = globalRes.data;
        setAllTests(data ?? []);
        setImportedIds(importedRes.data ?? []);
      } catch (error) {
        console.error("Error loading tests", error);
        toast({ title: "Error loading tests", variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
    };

    fetchAll();
  }, []);

  const handleImport = async (test: GlobalTest) => {
    try {
      await apiClient.post("/lab-tests/import-global", {
        globalTestId: test._id,
      });
      toast({ title: "Test imported successfully!" });
      setImportedIds((prev) => [...prev, test._id]);
    } catch (error) {
      console.error("Failed to import test", error);
      toast({ title: "Test already imported/exists!" });
    }
  };

  //---- bulk import-----
  const handleBulkImport = async () => {
    setIsBulkImporting(true);
    try {
      const res = await apiClient.post(
        "/lab-tests/import-global/bulk",
        {
          globalTestIds: selectedIds,
        }
      );

      const { imported, skipped, failed } = res.data;

      toast({
        title: `Imported ${imported.length} tests`,
        description:
          skipped.length || failed.length
            ? `${skipped.length} skipped, ${failed.length} failed`
            : undefined,
      });

      setImportedIds(prev => [
        ...new Set([...prev, ...imported]),
      ]);
      setSelectedIds([]);

    } catch {
      toast({
        title: "Bulk import failed",
        variant: "destructive",
      });
    }
  };

  // Local search
  const filteredTests = useMemo(() => {
    return allTests.filter((test) => {
      const matchesSearch =
        !searchQuery ||
        test.testName.toLowerCase().includes(searchQuery.toLowerCase());
      test.testCategory?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        test.testType?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        !selectedCategory || test.testCategory === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [allTests, searchQuery, selectedCategory]);


  const stats = useMemo(() => {
    if (!allTests.length) return [];

    const grouped: Record<string, number> = {};

    allTests.forEach((t) => {
      const cat = t.testCategory || "Uncategorized";
      grouped[cat] = (grouped[cat] || 0) + 1;
    });

    const total = allTests.length;

    return Object.entries(grouped).map(([category, count]) => ({
      category,
      total: count,
      percentage: Number(((count / total) * 100).toFixed(1)),
    }));
  }, [allTests]);


  // Apply pagination
  const start = (page - 1) * limit;
  const paginatedTests = filteredTests.slice(start, start + limit);
  const totalPages = Math.ceil(filteredTests.length / limit);

  return (
    <div className="w-full space-y-4">
      {/* 🔔 Banner */}
      <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 text-blue-700 px-3 py-1.5 rounded text-sm mb-4">
        <Info className="w-4 h-4" />
        <span>Please verify ranges according to your lab protocols.</span>
      </div>

      {/* Test Categories & Distribution */}

      <TestTypeDistribution stats={stats} loading={isLoading} showStatusCards={false} />

      {/* Search bar */}
      <Input
        autoFocus
        placeholder="Search tests..."
        value={searchQuery}
        onChange={(e) => {
          setSearchQuery(e.target.value);
          setPage(1); // reset page on search
        }}
        className="w-full"
      />
      <div className="flex flex-wrap gap-2 mb-3">
        <span className="text-sm text-muted-foreground mr-1">Filter by category:</span>
        {availableCategories.slice(0, 5).map(cat => (
          <Button
            key={cat}
            variant={selectedCategory === cat ? "default" : "outline"}
            size="sm"
            onClick={() => {
              setSelectedCategory(prev => prev === cat ? null : cat);
              setPage(1);
            }}
          >
            {cat}
          </Button>
        ))}
        {availableCategories.length > 5 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                More <ChevronDown className="ml-1" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {availableCategories.slice(5).map(cat => (
                <DropdownMenuItem
                  key={cat}
                  onClick={() => {
                    setSelectedCategory(cat);
                    setPage(1);
                  }}
                >
                  {cat}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {/* After the count paragraph */}
      <div className="flex flex-wrap items-center gap-2">
        {selectedCategory && (
          <span className="inline-flex items-center px-2 py-1 rounded-md bg-blue-100 text-blue-800 text-xs">
            Category: {selectedCategory}
            <button
              onClick={() => setSelectedCategory(null)}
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

      {/* ✅ Count */}
      <p className="text-sm text-muted-foreground">
        Showing <b>{filteredTests.length}</b> available tests
      </p>
      {selectedIds.length > 0 && (
        <div className="flex justify-end">
          <Button
            className="bg-sky-600 text-white"
            onClick={handleBulkImport}
            disabled={isBulkImporting}
          >
            {isBulkImporting ? "Importing..." : `Import Selected (${selectedIds.length})`}
          </Button>
        </div>
      )}


      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <input
                type="checkbox"
                checked={
                  paginatedTests.length > 0 &&
                  paginatedTests.every(
                    t => selectedIds.includes(t._id) || importedIds.includes(t._id)
                  )
                }
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedIds(prev => [
                      ...new Set([
                        ...prev,
                        ...paginatedTests
                          .filter(t => !importedIds.includes(t._id))
                          .map(t => t._id)
                      ])
                    ]);
                  } else {
                    setSelectedIds(prev =>
                      prev.filter(id =>
                        !paginatedTests.some(t => t._id === id)
                      )
                    );
                  }
                }}
              />
            </TableHead>

            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Type</TableHead>
            {/* <TableHead>Unit</TableHead> */}
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>


        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-4">
                Loading...
              </TableCell>
            </TableRow>
          ) : paginatedTests.length > 0 ? (
            paginatedTests.map((test) => (
              <TableRow key={test._id}>
                <TableCell>
                  <input
                    type="checkbox"
                    disabled={importedIds.includes(test._id)}
                    checked={isSelected(test._id)}
                    onChange={() => toggleSelect(test._id)}
                  />
                </TableCell>
                <TableCell>{test.testName}</TableCell>
                <TableCell>{test.testCategory}</TableCell>
                <TableCell>{test.testType}</TableCell>
                {/* <TableCell>{test.parameters?.[0]?.unit || "-"}</TableCell> */}
                <TableCell>
                  {importedIds.includes(test._id) ? (
                    <Button
                      disabled
                      className="bg-green-100 text-green-800 border border-green-300 cursor-default"
                      size="sm"
                    >
                      ✅ Imported
                    </Button>
                  ) : (
                    <Button
                      onClick={() => handleImport(test)}
                      className="bg-sky-500 hover:bg-sky-600 text-white"
                      size="sm"
                    >
                      Import
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-4">
                No results found
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {/* Pagination */}
      <div className="flex justify-center py-4">
        <Pagination
          count={totalPages}
          page={page}
          onChange={(_, newPage) => setPage(newPage)}
          color="primary"
        />
      </div>
    </div>
  );
}

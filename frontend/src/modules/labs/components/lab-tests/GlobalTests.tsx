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
import { AlertTriangle } from "lucide-react"; // icon for banner
import TestTypeDistribution from "./TestTypeDistribution";


interface GlobalTest {
  _id: string;
  testName: string;
  testCategory: string;
  domain: string;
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

  // Pagination
  const [page, setPage] = useState(1);
  const limit = 10;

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

  // Local search
  const filteredTests = useMemo(() => {
    if (!searchQuery) return allTests;
    return allTests.filter((t) =>
      t.testName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [allTests, searchQuery]);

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
      <div className="flex items-center gap-2 bg-yellow-100 border border-yellow-300 text-yellow-800 px-4 py-2 rounded-md text-sm">
        <AlertTriangle className="w-4 h-4" />
        <span>Please verify the ranges according to your Lab's Protocols.</span>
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

      {/* ✅ Count */}
      <p className="text-sm text-muted-foreground">
        Showing <b>{filteredTests.length}</b> available tests
      </p>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Unit</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-4">
                Loading...
              </TableCell>
            </TableRow>
          ) : paginatedTests.length > 0 ? (
            paginatedTests.map((test) => (
              <TableRow key={test._id}>
                <TableCell>{test.testName}</TableCell>
                <TableCell>{test.testCategory}</TableCell>
                <TableCell>{test.domain}</TableCell>
                <TableCell>{test.parameters?.[0]?.unit || "-"}</TableCell>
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

// src/components/lab-tests/GlobalTests.tsx

import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { apiClient } from "@/lib/api"; // your axios client
import { toast } from "@/components/ui/use-toast";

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
  const [globalTests, setGlobalTests] = useState<GlobalTest[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [importedIds, setImportedIds] = useState<string[]>([]);
   const [isLoading, setIsLoading] = useState(true); // ✅ loading flag




 useEffect(() => {
   const fetchAll = async () => {
     try {
       const [globalRes, importedRes] = await Promise.all([
         apiClient.get("/global-tests"),
         apiClient.get("/lab-tests/imported-global-ids"),
       ]);
       setGlobalTests(globalRes.data ?? []);
       setImportedIds(importedRes.data ?? []);
     } catch (error) {
       console.error("Error loading tests", error);
       toast({ title: "Error loading tests", variant: "destructive" });
     }finally {
              setIsLoading(false); // ✅ render starts only after this
            }
   };

   fetchAll();
 }, []);

    const refreshImportedIds = async () => {
      try {
        const res = await apiClient.get("/lab-tests/imported-global-ids");
        setImportedIds(res.data ?? []);
      } catch (err) {
        console.error("Failed to refresh imported list");
      }
    };



 // 1. Alphabetical sorting
      const filteredTests = globalTests
        .filter((test) =>
          test.testName.toLowerCase().includes(searchQuery.toLowerCase())
        )
        .sort((a, b) => a.testName.localeCompare(b.testName));


  const handleImport = async (test: GlobalTest) => {
    try {
      await apiClient.post("/lab-tests/import-global", {
        globalTestId: test._id,
       // testName: test.testName,
        //type: test.domain,           // ✅ domain mapped to type
        //category: test.testCategory, // ✅ testCategory mapped to category
        //parameters: test.parameters, // ✅ full parameter list also sent
      });
      const refreshed = await apiClient.get("/lab-tests/imported-global-ids");
       console.log("🔄 Refreshed Imported IDs:", refreshed.data);
      toast({ title: "Test imported successfully!" });
      setImportedIds([...importedIds, test._id]); // ✅ mark as imported
    } catch (error) {
      console.error("Failed to import test", error);
      toast({ title: "Test already imported/exists!" });
    }

  };
   // ✅ show loader while data is loading
        if (isLoading) {
          return <p className="text-muted-foreground text-sm">Loading tests...</p>;
        }


  return (
    <div className="space-y-4">
      <Input
        placeholder="Search tests..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="w-full"
      />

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
          {filteredTests.map((test) => (
            <TableRow key={test._id}>
              <TableCell>{test.testName}</TableCell>
              <TableCell>{test.testCategory}</TableCell>
              <TableCell>{test.domain}</TableCell>
              <TableCell>
                {test.parameters?.[0]?.unit || "-"}
              </TableCell>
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
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                    size="sm"
                  >
                    Import
                  </Button>
                )}

              </TableCell>
            </TableRow>
          ))}
        </TableBody>

      </Table>
    </div>
  );
}
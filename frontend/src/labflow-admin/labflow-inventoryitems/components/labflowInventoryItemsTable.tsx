import React, { useEffect, useState } from "react";
import { fetchlabflowInventoryItems } from "@labflow-inventoryitems/api/labflowInventoryApi";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableCell,
  TableHead,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";

interface LabflowInventoryItemsDialogProps {
  onImport?: (item: InventoryItem) => void;
  open: boolean;
  setOpen: (val: boolean) => void;
}

export function LabflowInventoryItemsDialog({
  onImport,
  open,
  setOpen,
  importedItemIds = [],
}: LabflowInventoryItemsDialogProps) {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"reagents" | "kits" | "sample-collection">("reagents");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let isMounted = true;
    if (!open) return;
    setLoading(true);
    const loadItems = async () => {
      try {
        const data = await fetchlabflowInventoryItems();
        if (isMounted) setItems(data);
      } catch (err) {
        if (isMounted) setError("Failed to load inventory items");
        console.error(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadItems();
    return () => {
      isMounted = false;
    };
  }, [open]);

  // --- Filtering logic ---
  let filteredItems = items.filter((item) => {
    if (tab === "reagents") return item.type?.toLowerCase() === "reagent";
    if (tab === "kits") return item.type?.toLowerCase() === "kit";
    if (tab === "sample-collection")
      return (
        item.category?.toLowerCase() === "sample collection" ||
        item.type?.toLowerCase() === "sample collection"
      );
    return true;
  });

  // --- Apply search filter on top ---
  if (search.trim()) {
    const query = search.trim().toLowerCase();
    filteredItems = filteredItems.filter((item) =>
      (item.name?.toLowerCase() ?? "").includes(query) ||
      (item.type?.toLowerCase() ?? "").includes(query) ||
      (item.category?.toLowerCase() ?? "").includes(query)
    );
  }
  // Sort by name
  filteredItems = filteredItems.sort((a, b) =>
    (a.name?.toLowerCase() ?? "").localeCompare(b.name?.toLowerCase() ?? "")
  );


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-w-2xl w-[96vw] sm:w-full p-0 rounded-2xl bg-background shadow-xl border"
        style={{ maxHeight: "90vh" }}
      >
        <div className="flex flex-col h-full">
          {/* Header & Close */}
          <div className="flex items-center justify-between p-4 border-b rounded-t-2xl bg-background z-10">
            <DialogTitle className="text-lg sm:text-2xl font-bold">Lab Flow Built-in Inventory Items</DialogTitle>
            <DialogClose asChild>
              <Button variant="ghost" size="icon" aria-label="Close">
                <span aria-hidden>×</span>
              </Button>
            </DialogClose>
          </div>

          {/* Tabs */}
          <Tabs value={tab} onValueChange={v => setTab(v as any)} className="w-full">
            <TabsList className="flex w-full bg-muted px-2 py-1 rounded-none border-b">
              <TabsTrigger value="reagents" className="flex-1 text-base">Reagents</TabsTrigger>
              <TabsTrigger value="kits" className="flex-1 text-base">Kits</TabsTrigger>
              <TabsTrigger value="sample-collection" className="flex-1 text-base">Sample Collection</TabsTrigger>
            </TabsList>
            <TabsContent value={tab} className="overflow-y-auto p-0">
              <div className="p-4 pb-2 max-h-[60vh] overflow-y-auto">
                {/* --- Search Bar --- */}
                <div className="mb-3">
                  <Input
                    placeholder="Search by name, type, or category…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full sm:w-96"
                  />
                </div>
                {/* --- Table / Cards --- */}
                {loading ? (
                  <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : error ? (
                  <div className="text-red-500">{error}</div>
                ) : filteredItems.length === 0 ? (
                  <div>No inventory items found</div>
                ) : (
                  <>
                    {/* Table on desktop/tablet */}
                    <div className="hidden sm:block relative w-full overflow-x-auto rounded-xl border bg-background shadow">
                      <Table className="min-w-[650px]">
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Unit</TableHead>
                            <TableHead className="text-right sticky right-0 bg-background z-10" style={{ minWidth: 90 }}>
                              Actions
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredItems.map((item) => (
                            <TableRow key={item._id} className="hover:bg-muted transition-colors">
                              <TableCell className="font-medium flex items-center gap-2"> {item.name} </TableCell>
                              <TableCell>{item.type}</TableCell>
                              <TableCell>{item.category}</TableCell>
                              <TableCell>{item.unit}</TableCell>
                              <TableCell className="text-right sticky right-0 bg-background z-10" style={{ minWidth: 90 }}>
                                {importedItemIds.includes(item._id) ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled
                                    className="w-full sm:w-auto bg-green-100 text-green-800 border-green-200 cursor-not-allowed hover:bg-green-100 hover:text-green-800 font-semibold"
                                    style={{
                                      pointerEvents: "none",
                                      opacity: 1,
                                    }}
                                  >
                                    Imported
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="w-full sm:w-auto"
                                    onClick={() => onImport?.(item)}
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
                    {/* Cards on mobile */}
                    <div className="flex flex-col gap-3 sm:hidden">
                      {filteredItems.map((item) => (
                        <div key={item._id} className="rounded-xl border bg-background shadow p-4 flex flex-col gap-2">
                          <div className="flex justify-between items-center">
                            <span className="font-semibold text-base">{item.name}</span>
                            <Button
                              disabled={importedItemIds.includes(item._id)}
                              variant="outline"
                              onClick={() => onImport?.(item)}
                            >
                              {importedItemIds.includes(item._id) ? "Imported" : "Import"}
                            </Button>

                          </div>
                          <div className="grid grid-cols-2 gap-x-3 text-sm text-muted-foreground">
                            <span className="font-medium">Type:</span>
                            <span>{item.type}</span>
                            <span className="font-medium">Category:</span>
                            <span>{item.category}</span>
                            <span className="font-medium">Unit:</span>
                            <span>{item.unit}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import React, { useEffect, useState } from "react";
import { fetchlabflowInventoryItems } from "@labflow-inventoryitems/api/labflowInventoryApi";
import {
  Table, TableHeader, TableBody, TableRow, TableCell, TableHead,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import Pagination from "@/components/Pagination";

interface LabflowInventoryItemsDialogProps {
  onImport?: (item: InventoryItem) => void;
  open: boolean;
  setOpen: (val: boolean) => void;
  importedItemIds?: string[];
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
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  // reset page on tab/search/open
  useEffect(() => { if (open) setPage(1); }, [tab, search, open]);

  useEffect(() => {
    let isMounted = true;
    if (!open) return;
    setLoading(true);

    (async () => {
      try {
        // tell backend which tab to fetch
        const extra =
          tab === "reagents" ? { type: "Reagent" } :
          tab === "kits" ? { type: "Kit" } :
          { type: "Sample Item" };

        const res = await fetchlabflowInventoryItems(search, page, pageSize, extra);

        // Defensive: accept {items,total} only
        const gotItems: InventoryItem[] = res?.items ?? [];
        const gotTotal: number = res?.total ?? 0;

        if (!isMounted) return;
        setItems(gotItems);
        setTotal(gotTotal);

        // clamp if page out of range
        const pages = Math.max(1, Math.ceil(gotTotal / pageSize));
        if (page > pages) {
          setPage(pages);
          return;
        }
      } catch (err: any) {
          const msg =
            err?.response?.data?.message ||
            err?.response?.data ||
            err?.message ||
            "Failed to load inventory items";
          if (isMounted) setError(String(msg));
        console.error(err);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();

    return () => { isMounted = false; };
  }, [open, tab, search, page, pageSize]);

  const totalPages = Math.max(1, Math.ceil((total || 0) / pageSize));

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-w-4xl w-[96vw] sm:w-full p-0 rounded-2xl bg-background shadow-xl border"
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
                {/* Search */}
                <div className="mb-3">
                  <Input
                    placeholder="Search by name, type, or category…"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full sm:w-96"
                  />
                </div>

                {/* Table / Cards */}
                {loading ? (
                  <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : error ? (
                  <div className="text-red-500">{error}</div>
                ) : (items.length === 0) ? (
                  <div>No inventory items found</div>
                ) : (
                  <>
                    {/* Desktop table */}
                    <div className="hidden sm:block relative w-full overflow-x-auto rounded-xl border bg-background shadow">
                      <Table className="min-w-[750px]">
                        <TableHeader>
                          <TableRow>
                            <TableHead>#</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Purchased as</TableHead>
                            <TableHead>Unit</TableHead>
                            <TableHead className="text-right sticky right-0 bg-background z-50" style={{ minWidth: 90 }}>
                              Actions
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {items.map((item, idx) => (
                            <TableRow key={item._id} className="hover:bg-muted transition-colors">
                              <TableCell>{(page - 1) * pageSize + idx + 1}</TableCell>
                              <TableCell className="font-medium flex items-center gap-5">{item.name}</TableCell>
                              <TableCell>{item.type}</TableCell>
                              <TableCell>{item.category}</TableCell>
                              <TableCell>{item.purchasedAs}</TableCell>
                              <TableCell>{item.unit}</TableCell>
                              <TableCell className="text-right sticky right-0 bg-background z-10" style={{ minWidth: 90 }}>
                                {importedItemIds.includes(String(item._id)) ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled
                                    className="w-full sm:w-auto bg-green-100 text-green-800 border-green-200 cursor-not-allowed hover:bg-green-100 hover:text-green-800 font-semibold"
                                    style={{ pointerEvents: "none", opacity: 1 }}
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

                    {/* Mobile cards */}
                    <div className="flex flex-col gap-3 sm:hidden">
                      {items.map((item, idx) => (
                        <div key={item._id} className="rounded-xl border bg-background shadow p-4 flex flex-col gap-2">
                          <div className="flex justify-between items-center">
                            <span className="font-semibold text-base">
                              {(page - 1) * pageSize + idx + 1}. {item.name}
                            </span>
                            <Button
                              disabled={importedItemIds.includes(String(item._id))}
                              variant="outline"
                              onClick={() => onImport?.(item)}
                            >
                              {importedItemIds.includes(String(item._id)) ? "Imported" : "Import"}
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 gap-x-3 text-sm text-muted-foreground">
                            <span className="font-medium">Type:</span>
                            <span>{item.type}</span>
                            <span className="font-medium">Category:</span>
                            <span>{item.category}</span>
                            <span className="font-medium">Purchased as:</span>
                            <span>{item.purchasedAs}</span>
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

          {/* Pagination */}
          <div className="px-4 pb-4">
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={(p) => setPage(Math.max(1, p))}
              onPageSizeChange={(s) => { setPageSize(s); setPage(1); }}
              pageSizeOptions={[10, 25, 50, 100]}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

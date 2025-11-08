import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ChevronDown, ChevronRight, Edit, Trash2, Truck, MoreVertical,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getExpiryStatus } from "@inventory/util/expiryHelpers";
import { getLowStockStatus } from "@/modules/Inventory/util/lowStockHelpers";
import { ReorderDialog } from "@/modules/Inventory/components/ReorderDialog";
import { fetchBatchesByItem } from "@inventory/api/stock"; // CURSOR BASED API!
import { IfHasPermission } from "@/components/secure/IfHasPermission";


// --- TYPES ---
export interface InventoryBatch {
  id: string;
  itemId: string;
  batchNumber: string;
  quantity: number;
  unit: string;
  size?: string;
  expiryDate?: string | Date;
  receivedDate?: string | Date;
  supplierName?: string;
  entryMode?: "total" | "boxes" | "bottles" | "kits";
  numberOfBoxes?: number;
  unitsPerBox?: number;
  numberOfBottles?: number;
  volumePerBottle?: number;
  numberOfKits?: number;
  testsPerKit?: number;
  lowStockThreshold?: number;
}

export interface InventoryGroupedItem {
  itemId: string;
  name: string;
  color?: string;
  type: string;
  totalQuantity: number;
  isLowStock?: boolean;
}

interface BatchesPaging {
  list: InventoryBatch[];
  hasMore: boolean;
  nextCursor?: string;
  loading?: boolean;
}
interface Props {
  summaries?: InventoryGroupedItem[];
  onEditBatch?: (batch: InventoryBatch) => void;
  onDeleteBatch?: (batch: InventoryBatch) => void;
  onIssueStock?: (batch: InventoryBatch) => void;
  pageSize?: number; // default 3
}

// --- HELPERS ---
const plural = (n: number, one: string, many?: string) => `${n} ${n === 1 ? one : many ?? one + "s"}`;
const safeDate = (d?: string | Date) => {
  if (!d) return "—";
  const dt = new Date(d);
  return !isNaN(dt.getTime())
    ? dt.toLocaleDateString(undefined, { month: "short", day: "2-digit", year: "numeric" })
    : "—";
};
const renderPerUnitSize = (b: InventoryBatch) => {
  if (b.entryMode === "bottles" && b.volumePerBottle)
    return `${b.volumePerBottle} ${b.unit} per Bottle`;
  if (b.entryMode === "kits" && b.testsPerKit)
    return `${b.testsPerKit} Tests per Kit`;
  if (b.entryMode === "boxes" && b.unitsPerBox)
    return `${b.unitsPerBox} ${b.unit} per Box`;
  return b.size ?? "—";
};
const renderAvailable = (b: InventoryBatch) => {
  switch (b.entryMode) {
    case "bottles":
      return (
        <>
          <span className="font-semibold">{plural(b.quantity, "Bottle")}</span>
          {b.volumePerBottle && (
            <span className="text-xs text-muted-foreground">
              {plural(b.quantity, "Bottle")} × {b.volumePerBottle} {b.unit}
            </span>
          )}
        </>
      );
    case "kits":
      return (
        <>
          <span className="font-semibold">{plural(b.numberOfKits ?? b.quantity, "Kit")}</span>
          {b.testsPerKit && (
            <span className="text-xs text-muted-foreground">
              {plural(b.numberOfKits ?? b.quantity, "Kit")} × {b.testsPerKit} Tests
            </span>
          )}
        </>
      );
    case "boxes":
      return (
        <>
          <span className="font-semibold">{plural(b.numberOfBoxes ?? b.quantity, "Box", "Boxes")}</span>
          {b.unitsPerBox && (
            <span className="text-xs text-muted-foreground">
              {plural(b.numberOfBoxes ?? b.quantity, "Box", "Boxes")} × {b.unitsPerBox}
            </span>
          )}
        </>
      );
    default:
      return <span className="font-semibold">{b.quantity.toLocaleString()}</span>;
  }
};

export function InventoryBatchTable({
  summaries = [],
  onEditBatch, onDeleteBatch, onIssueStock, pageSize = 3,
}: Props) {
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [batchesMap, setBatchesMap] = useState<Record<string, BatchesPaging>>({});
  const [reorderOpen, setReorderOpen] = useState(false);

  // Expand/collapse with lazy load
  const handleExpandGroup = async (itemId: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
    // Only fetch if not loaded yet
    if (!batchesMap[itemId]) {
      setBatchesMap(m => ({ ...m, [itemId]: { list: [], hasMore: false, loading: true } }));
      try {
        const { batches, hasMore, nextCursor } = await fetchBatchesByItem(itemId, undefined, undefined, pageSize);
        setBatchesMap(m => ({
          ...m,
          [itemId]: { list: batches, hasMore, nextCursor, loading: false }
        }));
      } catch (err) {
        setBatchesMap(m => ({ ...m, [itemId]: { list: [], hasMore: false, loading: false } }));
      }
    }
  };

  // Load more for that item
  const handleLoadMore = async (itemId: string) => {
    const entry = batchesMap[itemId];
    if (!entry?.hasMore || entry.loading) return;
    setBatchesMap(m => ({
      ...m, [itemId]: { ...entry, loading: true }
    }));
    try {
      const { batches, hasMore, nextCursor } = await fetchBatchesByItem(
        itemId, entry.nextCursor, undefined, pageSize
      );
      setBatchesMap(m => ({
        ...m,
        [itemId]: {
          list: [...entry.list, ...batches],
          hasMore,
          nextCursor,
          loading: false,
        }
      }));
    } catch (err) {
      setBatchesMap(m => ({
        ...m, [itemId]: { ...entry, loading: false }
      }));
    }
  };

  // Utility: After edit/add/delete, reload batches for that item (first page only)
  const reloadBatches = async (itemId: string) => {
    setBatchesMap(m => ({ ...m, [itemId]: { ...m[itemId], loading: true } }));
    try {
      const { batches, hasMore, nextCursor } = await fetchBatchesByItem(itemId, undefined, undefined, pageSize);
      setBatchesMap(m => ({
        ...m,
        [itemId]: { list: batches, hasMore, nextCursor, loading: false }
      }));
    } catch {
      setBatchesMap(m => ({ ...m, [itemId]: { list: [], hasMore: false, loading: false } }));
    }
  };

  // --- UI RENDER ---
  if (!summaries.length) {
    return (
      <div className="rounded-xl border border-border bg-card p-16 text-center">
        <Truck className="mx-auto mb-4 h-16 w-16 text-muted-foreground" />
        <h3 className="text-lg font-semibold">No inventory batches found</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Start by adding your first batch to track stock levels.
        </p>
      </div>
    );
  }

  return (
    <IfHasPermission permission="check_stock">
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Inventory Items</h2>
          <IfHasPermission permission="reorder_stock">
            <Button variant="default" onClick={() => setReorderOpen(true)}>
              Reorder Suggestions
            </Button>
          </IfHasPermission>
        </div>
        {summaries.map(group => {
          const isOpen = expandedGroups.has(group.itemId);
          const batchesObj = batchesMap[group.itemId] || { list: [], hasMore: false, loading: false };
          const batches = batchesObj.list;

          return (
            <div key={group.itemId} className="border rounded-lg overflow-hidden">
              {/* Group header */}
              <div
                className="flex items-center justify-between bg-muted/50 px-4 py-3 cursor-pointer hover:bg-muted/70"
                onClick={() => handleExpandGroup(group.itemId)}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="h-5 w-5 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="h-5 w-5 flex-shrink-0" />
                  )}
                  {group.color && (
                    <span
                      className="inline-block h-3 w-3 rounded-full border flex-shrink-0"
                      style={{ backgroundColor: group.color }}
                    />
                  )}
                  <span className="font-medium text-foreground truncate">
                    {group.name}
                  </span>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-semibold">{group.totalQuantity.toLocaleString()}</span>
                  {group.totalQuantity === 0 ? (
                    <Badge className="bg-red-600 text-white text-xs font-bold ml-1 animate-bounce">
                      Out of Stock
                    </Badge>
                  ) : group.isLowStock ? (
                    <Badge className="bg-red-100 text-red-700 text-xs font-bold animate-pulse ml-1">
                      Low Stock
                    </Badge>
                  ) : null}
                  <Badge
                    className={cn(
                      "text-xs font-medium whitespace-nowrap",
                      group.type === "Sample Item" && "bg-emerald-100 text-emerald-700",
                      group.type === "Reagent" && "bg-cyan-100 text-cyan-700",
                      group.type === "Kit" && "bg-cyan-200 text-cyan-600",
                      group.type === "PPE/Consumable" && "bg-orange-100 text-orange-700",
                      group.type === "Radiology Supply" && "bg-purple-100 text-purple-700"
                    )}
                  >
                    {group.type}
                  </Badge>
                </div>
              </div>
              {/* Expanded Table */}
              {isOpen && (
                <div className="overflow-x-auto">
                  <table className="min-w-[650px] w-full table-fixed text-sm">
                    <thead className="bg-muted/30">
                      <tr>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Batch #</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Available</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Per-Unit Size</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap hidden md:table-cell">Received</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap">Expiry</th>
                        <th className="px-4 py-2 text-left whitespace-nowrap hidden sm:table-cell">Supplier</th>
                        <th className="px-4 py-2 text-center whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {batchesObj.loading ? (
                        <tr>
                          <td colSpan={7} className="text-center p-4">Loading…</td>
                        </tr>
                      ) : (
                        batches.map((batch) => {
                          const isOutOfStock = batch.quantity === 0;
                          return (
                            <tr key={batch.id} className="hover:bg-muted/20">
                              <td className="px-4 py-2 font-mono">{batch.batchNumber}</td>
                              <td className="px-4 py-2">
                                <div className="flex flex-col gap-1">
                                  {renderAvailable(batch)}
                                  {isOutOfStock && (
                                    <span className="inline-block text-xs font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded">
                                      Out of Stock
                                    </span>
                                  )}
                                  {getLowStockStatus?.(batch.quantity, batch.lowStockThreshold)}
                                </div>
                              </td>
                              <td className="px-4 py-2">
                                <Badge variant="outline" className="text-xs">
                                  {renderPerUnitSize(batch)}
                                </Badge>
                              </td>
                              <td className="px-4 py-2 hidden md:table-cell">
                                {safeDate(batch.receivedDate)}
                              </td>
                              <td className="px-4 py-2">
                                <div className="min-w-[170px] max-w-[200px] whitespace-nowrap flex flex-col gap-0">
                                  {!isOutOfStock ? (
                                    <span>{getExpiryStatus(batch.expiryDate)}</span>
                                  ) : (
                                    <span className="text-xs text-muted-foreground italic">
                                      (Batch exhausted)
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-2 hidden sm:table-cell">
                                {batch.supplierName || "—"}
                              </td>
                              <td className="px-2 py-2 text-center">
                                <div className="hidden min-[480px]:flex gap-1 justify-center">
                                  <IfHasPermission permission="edit_stock">
                                    <Button size="sm" variant="ghost" aria-label="Edit Batch"
                                      onClick={e => { e.stopPropagation(); onEditBatch?.(batch); }} disabled={isOutOfStock}
                                      className="p-0 h-7 w-7">
                                      <Edit className="h-4 w-4" />
                                    </Button>
                                  </IfHasPermission>
                                  <IfHasPermission permission="delete_stock">
                                    <Button size="sm" variant="ghost" aria-label="Delete Batch"
                                      onClick={e => { e.stopPropagation(); onDeleteBatch?.(batch); }} disabled={isOutOfStock}
                                      className="p-0 h-7 w-7">
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </IfHasPermission>
                                  <IfHasPermission permission="issue_stock">
                                    <Button size="sm" variant="ghost" aria-label="Issue Stock"
                                      onClick={() => onIssueStock?.(batch)} disabled={isOutOfStock}
                                      className={isOutOfStock ? "opacity-50 cursor-not-allowed" : ""}
                                      title={isOutOfStock ? "Cannot issue: Out of stock" : ""}>
                                      <Truck className="h-4 w-4" />
                                    </Button>
                                  </IfHasPermission>
                                </div>
                                <div className="min-[480px]:hidden flex justify-center">
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button size="icon" variant="ghost" aria-label="Actions">
                                        <MoreVertical className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" >
                                      <IfHasPermission permission="edit_stock">
                                        <DropdownMenuItem onClick={e => { e.stopPropagation(); onEditBatch?.(batch); }}>
                                          <Edit className="h-4 w-4 mr-2" /> Edit
                                        </DropdownMenuItem>
                                      </IfHasPermission>
                                      <IfHasPermission permission="delete_stock">
                                        <DropdownMenuItem onClick={e => { e.stopPropagation(); onDeleteBatch?.(batch); }}>
                                          <Trash2 className="h-4 w-4 mr-2" /> Delete
                                        </DropdownMenuItem>
                                      </IfHasPermission>
                                      <IfHasPermission permission="issue_stock">
                                        <DropdownMenuItem
                                          onClick={() => !isOutOfStock && onIssueStock?.(batch)}
                                          disabled={isOutOfStock}
                                          className={isOutOfStock ? "opacity-50 cursor-not-allowed" : ""}>
                                          <Truck className="h-4 w-4 mr-2" /> Issue
                                        </DropdownMenuItem>
                                      </IfHasPermission>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                  {/* Load more if backend says hasMore */}
                  {batchesObj.hasMore && !batchesObj.loading && (
                    <div className="p-4 flex justify-center">
                      <Button onClick={() => handleLoadMore(group.itemId)}>Load More</Button>
                    </div>
                  )}
                </div>
              )}
              <ReorderDialog open={reorderOpen} onOpenChange={setReorderOpen} />
            </div>
          );
        })}
      </div>
    </IfHasPermission>
  );
}

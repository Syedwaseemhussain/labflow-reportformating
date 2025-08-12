import React, { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ChevronDown,
  ChevronRight,
  Edit,
  Trash2,
  Truck,
  MoreVertical,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getExpiryStatus } from "@inventory/util/expiryHelpers";
import { getLowStockStatus } from "@/modules/Inventory/util/lowStockHelpers";
import { ReorderDialog } from "@/modules/Inventory/components/ReorderDialog";

export interface InventoryBatch {
  id: string;
  itemId: string;
  batchNumber: string;
  /** container count for 'boxes' | 'bottles' | 'kits', or total for 'total' */
  quantity: number;
  /** base unit like ml | pcs | tests */
  unit: string;
  /** free text size if applicable */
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

interface Props {
  summaries?: InventoryGroupedItem[];
  batchesMap?: Record<string, InventoryBatch[]>;
  expandedGroups?: Set<string>;
  onToggleGroup?: (itemId: string) => void;
  loadMore?: (itemId: string) => Promise<void>;
  onEditBatch?: (batch: InventoryBatch) => void;
  onDeleteBatch?: (batch: InventoryBatch) => void;
  onIssueStock?: (batch: InventoryBatch) => void;
  pageSize?: number;
}

const plural = (n: number, one: string, many?: string) =>
  `${n} ${n === 1 ? one : many ?? one + "s"}`;

const safeDate = (d?: string | Date) => {
  if (!d) return "—";
  const dt = new Date(d);
  const ok = !isNaN(dt.getTime());
  return ok ? dt.toLocaleDateString(undefined, { month: "short", day: "2-digit", year: "numeric" }) : "—";
};

const isInventoryBatch = (obj: any): obj is InventoryBatch =>
  obj &&
  typeof obj === "object" &&
  "id" in obj &&
  "quantity" in obj &&
  typeof obj.quantity === "number";

const normalizeBatches = (batches: unknown): InventoryBatch[] => {
  if (!Array.isArray(batches)) return [];
  return batches.reduce<InventoryBatch[]>((acc, batch) => {
    if (isInventoryBatch(batch)) {
      acc.push({
        ...batch,
        id: String(batch.id),
        itemId: String((batch as any).itemId ?? ""),
        unit: batch.unit || "units",
        quantity: Number(batch.quantity) || 0,
        size: batch.size || undefined,
      });
    }
    return acc;
  }, []);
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
          {b.volumePerBottle ? (
            <span className="text-xs text-muted-foreground">
              {plural(b.quantity, "Bottle")} × {b.volumePerBottle} {b.unit}
            </span>
          ) : null}
        </>
      );
    case "kits": {
      const kits = b.numberOfKits ?? b.quantity;
      return (
        <>
          <span className="font-semibold">{plural(kits, "Kit")}</span>
          {b.testsPerKit ? (
            <span className="text-xs text-muted-foreground">
              {plural(kits, "Kit")} × {b.testsPerKit} Tests
            </span>
          ) : null}
        </>
      );
    }
    case "boxes": {
      const boxes = b.numberOfBoxes ?? b.quantity;
      return (
        <>
          <span className="font-semibold">{plural(boxes, "Box", "Boxes")}</span>
          {b.unitsPerBox ? (
            <span className="text-xs text-muted-foreground">
              {plural(boxes, "Box", "Boxes")} × {b.unitsPerBox}
            </span>
          ) : null}
        </>
      );
    }
    default:
      return <span className="font-semibold">{b.quantity.toLocaleString()}</span>;
  }
};

export  function InventoryBatchTable({
  summaries = [],
  batchesMap = {},
  expandedGroups = new Set<string>(),
  onToggleGroup = () => {},
  loadMore = async () => {},
  onEditBatch,
  onDeleteBatch,
  onIssueStock,
  pageSize = 50,
}: Props) {
  const [reorderOpen, setReorderOpen] = useState(false);

  const getBatchesForGroup = (itemId: string): InventoryBatch[] =>
    normalizeBatches(batchesMap[itemId] || []);

  const computeSizeBuckets = (batches: InventoryBatch[]) =>
    batches.reduce<Record<string, number>>((acc, b) => {
      // skip expired
      if (b.expiryDate && new Date(b.expiryDate) < new Date()) return acc;

      let sizeKey = "Standard";
      if (b.entryMode === "bottles" && b.volumePerBottle) sizeKey = `${b.volumePerBottle} ml Bottle`;
      else if (b.entryMode === "kits" && b.testsPerKit) sizeKey = `${b.testsPerKit} Tests Kit`;
      else if (b.entryMode === "boxes" && b.unitsPerBox) sizeKey = `${b.unitsPerBox} per Box`;
      else if (typeof b.size === "string" && b.size.trim()) sizeKey = b.size.trim();

      const qty =
        b.entryMode === "bottles"
          ? b.numberOfBottles ?? b.quantity
          : b.entryMode === "kits"
          ? b.numberOfKits ?? b.quantity
          : b.entryMode === "boxes"
          ? b.numberOfBoxes ?? b.quantity
          : b.quantity;

      if (qty > 0) acc[sizeKey] = (acc[sizeKey] || 0) + qty;
      return acc;
    }, {});

    const computed = useMemo(() => {
      return summaries.map((group) => {
        const batches = getBatchesForGroup(group.itemId);
        const sizeBuckets = computeSizeBuckets(batches);
        const hasMore = batches.length >= pageSize;
        return { group, batches, sizeBuckets, hasMore };
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [summaries, batchesMap, pageSize]);

  if (summaries.length === 0) {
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
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Inventory Items</h2>
        <Button variant="default" onClick={() => setReorderOpen(true)}>
          Reorder Suggestions
        </Button>
      </div>

      {computed.map(({ group, batches, sizeBuckets, hasMore }) => {
        const isOpen = expandedGroups.has(group.itemId);
        return (
          <div key={group.itemId} className="border rounded-lg overflow-hidden">
            {/* Group header */}
            <div
              className="flex items-center justify-between bg-muted/50 px-4 py-3 cursor-pointer hover:bg-muted/70"
              onClick={() => onToggleGroup(group.itemId)}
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
                <span className="font-semibold">
                  {group.totalQuantity.toLocaleString()}
                </span>

                {group.totalQuantity === 0 ? (
                  <Badge className="bg-red-600 text-white text-xs font-bold ml-1 animate-bounce">
                    Out of Stock
                  </Badge>
                ) : group.isLowStock ? (
                  <Badge className="bg-red-100 text-red-700 text-xs font-bold animate-pulse ml-1">
                    Low Stock
                  </Badge>
                ) : null}

                <div className="flex flex-wrap gap-1">
                  {Object.entries(sizeBuckets).map(
                    ([sz, qty]) =>
                      qty > 0 && (
                        <Badge
                          key={sz}
                          variant="outline"
                          className="text-xs whitespace-nowrap"
                        >
                          {sz} <span className="font-normal">({qty})</span>
                        </Badge>
                      )
                  )}
                </div>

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

            {/* Expanded sub-table */}
            {isOpen && (
              <div className="overflow-x-auto">
                <table className="min-w-[650px] w-full table-fixed text-sm">
                  <thead className="bg-muted/30">
                    <tr>
                      <th className="px-4 py-2 text-left whitespace-nowrap">
                        Batch #
                      </th>
                      <th className="px-4 py-2 text-left whitespace-nowrap">
                        Available
                      </th>
                      <th className="px-4 py-2 text-left whitespace-nowrap">
                        Per-Unit Size
                      </th>
                      <th className="px-4 py-2 text-left whitespace-nowrap hidden md:table-cell">
                        Received
                      </th>
                      <th className="px-4 py-2 text-left whitespace-nowrap">
                        Expiry
                      </th>
                      <th className="px-4 py-2 text-left whitespace-nowrap hidden sm:table-cell">
                        Supplier
                      </th>
                      <th className="px-4 py-2 text-center whitespace-nowrap">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border/50">
                    {batches.map((batch) => {
                      const isOutOfStock = batch.quantity === 0;

                      return (
                        <tr key={batch.id} className="hover:bg-muted/20">
                          <td className="px-4 py-2 font-mono">
                            {batch.batchNumber}
                          </td>

                          {/* Available */}
                          <td className="px-4 py-2">
                            <div className="flex flex-col gap-1">
                              {renderAvailable(batch)}
                              {isOutOfStock && (
                                <span className="inline-block text-xs font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded">
                                  Out of Stock
                                </span>
                              )}
                              {getLowStockStatus?.(
                                batch.quantity,
                                batch.lowStockThreshold
                              )}
                            </div>
                          </td>

                          {/* Per-Unit Size */}
                          <td className="px-4 py-2">
                            <Badge variant="outline" className="text-xs">
                              {renderPerUnitSize(batch)}
                            </Badge>
                          </td>

                          {/* Received */}
                          <td className="px-4 py-2 hidden md:table-cell">
                            {safeDate(batch.receivedDate)}
                          </td>

                          {/* Expiry */}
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

                          {/* Supplier */}
                          <td className="px-4 py-2 hidden sm:table-cell">
                            {batch.supplierName || "—"}
                          </td>

                          {/* Actions */}
                          <td className="px-2 py-2 text-center">
                            <div className="hidden min-[480px]:flex gap-1 justify-center">
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label="Edit Batch"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onEditBatch?.(batch);
                                }}
                                className="p-0 h-7 w-7"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>

                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label="Delete Batch"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteBatch?.(batch);
                                }}
                                className="p-0 h-7 w-7"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>

                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label="Issue Stock"
                                onClick={() => onIssueStock?.(batch)}
                                disabled={isOutOfStock}
                                className={isOutOfStock ? "opacity-50 cursor-not-allowed" : ""}
                                title={isOutOfStock ? "Cannot issue: Out of stock" : ""}
                              >
                                <Truck className="h-4 w-4" />
                              </Button>
                            </div>

                            <div className="min-[480px]:hidden flex justify-center">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button size="icon" variant="ghost" aria-label="Actions">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onEditBatch?.(batch);
                                    }}
                                  >
                                    <Edit className="h-4 w-4 mr-2" /> Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDeleteBatch?.(batch);
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4 mr-2" /> Delete
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => !isOutOfStock && onIssueStock?.(batch)}
                                    disabled={isOutOfStock}
                                    className={isOutOfStock ? "opacity-50 cursor-not-allowed" : ""}
                                  >
                                    <Truck className="h-4 w-4 mr-2" /> Issue
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {hasMore && (
                  <div className="p-4 flex justify-center">
                    <Button onClick={() => loadMore(group.itemId)}>Load more</Button>
                  </div>
                )}
              </div>
            )}

            <ReorderDialog open={reorderOpen} onOpenChange={setReorderOpen} />
          </div>
        );
      })}
    </div>
  );
}

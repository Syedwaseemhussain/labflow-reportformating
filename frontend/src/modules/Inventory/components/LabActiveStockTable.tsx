import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Truck, CheckCircle, XCircle, Clock, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { MarkIssueDialog } from "@inventory/components/MarkIssueDialog";
import {
  fetchLabActiveStock,
  approveStockIssue,
  rejectStockIssue,
} from "@inventory/api/labActiveStockApi";
import { getExpiryStatus } from "@inventory/util/expiryHelpers";
import { getVolumeDisplay } from "@inventory/util/parseVolume";
import { isNew } from "@inventory/util/isNew";
import dayjs from "dayjs";

import Pagination from "@/components/Pagination";

/* ---------- helpers ---------- */

const isLiquidUnit = (unit?: string) => {
  const u = (unit || "").trim().toLowerCase();
  return u === "ml" || u === "l" || u === "liter" || u === "litre";
};

const pluralize = (word: string, n: number) => (n === 1 ? word : `${word}s`);

const containerLabel = (q: number, unit?: string, entryMode?: string) => {
  const em = (entryMode || "").toLowerCase();
  if (em === "boxes") return pluralize("box", q);
  if (em === "kits") return pluralize("kit", q);
  if (em === "bottles") return pluralize("bottle", q);
  if (isLiquidUnit(unit)) return pluralize("bottle", q); // liquids -> bottles
  const u = (unit || "").toLowerCase() || "unit";
  return pluralize(u, q); // vial/tube/pcs/unit...
};
//-------------Set kits as tests per kit----------
const getAvailabilityUnit = (
  itemType?: string,
  itemUnit?: string,
  entryMode?: string
) => {
  const normalizedType = (itemType || "").toLowerCase();
  const normalizedUnit = (itemUnit || "").toLowerCase();
  const normalizedEntryMode = (entryMode || "").toLowerCase();

  // Kits → availability base unit = tests
  if (
    normalizedType.includes("kit") ||
    normalizedUnit === "kit" ||
    normalizedEntryMode === "kits"
  ) {
    return "tests";
  }

  // Reagents / liquids → availability base unit = ml
  if (
    normalizedType.includes("reagent") ||
    isLiquidUnit(normalizedUnit) ||
    normalizedEntryMode === "bottles"
  ) {
    return "ml";
  }

  // Others → same as item unit (vial/piece/…)
  return itemUnit || "units";
};


function isLowStock(unitLabel: string, qtyBaseUnits: number) {
  const LIQUID_LOW = 70; // ml
  const UNIT_LOW = 25;   // pcs/tests
  const u = (unitLabel || "").toLowerCase();
  const liquid = u === "ml" || u === "l" || u === "liter" || u === "litre";
  return liquid ? (qtyBaseUnits || 0) < LIQUID_LOW : (qtyBaseUnits || 0) < UNIT_LOW;
}

export function getTypeBadgeColor(type: string) {
  switch (type) {
    case "Reagent/Kit":
    case "Reagent":
    case "Kit":
      return "bg-cyan-100 text-cyan-700 hover:bg-cyan-200";
    case "Sample Item":
      return "bg-emerald-100 text-emerald-700 hover:bg-emerald-200";
    case "PPE/Consumable":
      return "bg-orange-100 text-orange-700 hover:bg-orange-200";
    case "Radiology Supply":
      return "bg-purple-100 text-purple-700 hover:bg-purple-200";
    default:
      return "bg-muted text-muted-foreground hover:bg-muted/80";
  }
}

/* ---------- types ---------- */

type IssueStatus = "pending" | "approved" | "rejected" | "partial_rejection";

interface Batch {
  id: string;
  _id?: string;
  itemId: string;
  itemName: string;
  batchNumber: string;
  displayUnit?: string;
  quantity: number;              // containers/units issued (count)
  //available?: number;            // ✅ remaining in base units (ml/tests/pcs)
  unit: string;                  // "ml" | "tests" | "pcs" | "vial" ...
  entryMode?: "boxes" | "kits" | "bottles" | "direct" | string;
  status: IssueStatus;
  type?: string;                 // "Reagent", "Sample Item", ...
  issuedTo?: string;
  issuedBy?: string;
  receivedDate?: string;
  expiryDate?: string;
  createdAt?: string;
  remarks?: string;
  corrections?: Array<{ remarks?: string }>;
}

interface GroupedItem {
  itemId: string;
  itemName: string;
  color?: string;
  type: string;
  totalQuantity: number;           // sum of approved available (base units)
  sizeBuckets: Record<string, number>; // key = unit ("ml","pcs","tests"), value = base units
  batches: Batch[];
}

/* ---------- component ---------- */

export function LabActiveStockTable() {
  const [summaries, setSummaries] = useState<GroupedItem[]>([]);
  const [expandedGroups, setExpandedGroups] = useState(new Set<string>());
  const [batchesMap, setBatchesMap] = useState<Record<string, Batch[]>>({});
  const [loading, setLoading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [showNewOnly, setShowNewOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"pending" | "approved" | "issues" | "all">(
    "pending"
  );
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);


  useEffect(() => {
    reloadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, showNewOnly, search]);

  async function reloadData() {
    setLoading(true);
    try {
      const res = await fetchLabActiveStock(page, pageSize);
      const groupMap = new Map<string, GroupedItem>();
       console.log(res.data)


      for (const row of res.data as Batch[]) {
          // NEW: compute display unit once
            const availabilityUnit = getAvailabilityUnit(row.type, row.unit, row.entryMode);
            row.displayUnit = availabilityUnit;

        const groupKey = String(row.itemId).trim();
        if (!groupKey) continue;

        if (!groupMap.has(groupKey)) {
          groupMap.set(groupKey, {
            itemId: groupKey,
            itemName: row.itemName || (row as any).name || "",
            color: (row as any).color || "",
            type: row.type || "",
            totalQuantity: 0,
            sizeBuckets: {},
            batches: [],
          });
        } 

        const group = groupMap.get(groupKey)!;

        // header buckets: unit => available (base units)
        const bucketKey = row.unit || "unit";
        //if ((row.status === "approved" || row.status === "partial_rejection") && (row.available ?? 0) > 0) {
        if (row.status === "approved" && (row.available ?? row.quantity ?? 0) > 0) {
          group.sizeBuckets[availabilityUnit] = (group.sizeBuckets[availabilityUnit] || 0) + (row.available ?? 0);
          group.totalQuantity += row.available ?? 0;
          console.log(group.totalQuantity);
        }

        // unique push
        const batchKey = //`${row.batchId || row.batchNumber}-${row.status}`;
          String(row.id || row._id || `${row.itemId}-${row.batchNumber}-${row.issuedTo || ""}`) ||"";
         if (!group.batches.some((b) => `${b.batchId || b.batchNumber}-${b.status}` === batchKey)) {
          group.batches.push(row);
        }
      }

      // sort inside group
      groupMap.forEach((g) => {
        g.batches.sort((a, b) => {
          const order = (s: IssueStatus) =>
            s === "pending" ? 0 : s === "approved" ? 1 : s === "partial_rejection" ? 2 : 3;
          return order(a.status) - order(b.status);
        });
      });

      setSummaries(Array.from(groupMap.values()));
      setBatchesMap({});
      setTotal(res.total ?? 0);

      if (statusFilter === "pending") {
        const hasPending = Array.from(groupMap.values()).some((g) =>
          g.batches.some((b) => b.status === "pending")
        );
        if (!hasPending) setStatusFilter("approved");
      }
    } finally {
      setLoading(false);
    }
  }

  function toggleGroup(itemId: string) {
    const next = new Set(expandedGroups);
    if (next.has(itemId)) next.delete(itemId);
    else {
      next.add(itemId);
      const g = summaries.find((x) => x.itemId === itemId);
      if (g) setBatchesMap((m) => ({ ...m, [itemId]: g.batches || [] }));
    }
    setExpandedGroups(next);
  }

  const handleApprove = async (batchId: string) => {
    await approveStockIssue(batchId);
    await reloadData();
  };

  const handleMarkIssue = (batch: Batch) => {
    setSelectedBatch(batch);
    setShowDialog(true);
  };

  const handleDialogSubmit = async (data: any) => {
    if (!selectedBatch) return;
    await rejectStockIssue(selectedBatch.id, data);
    setShowDialog(false);
    setSelectedBatch(null);
    await reloadData();
  };

  // filtering
  const searchTerm = search.trim().toLowerCase();
  const filteredSummaries = summaries
    .map((group) => {
      let batches = (batchesMap[group.itemId] || group.batches || []).slice();

      if (statusFilter !== "all") {
        if (statusFilter === "issues") {
          batches = batches.filter(
            (b) => b.status === "rejected" || b.status === "partial_rejection"
          );
        }else {
          batches = batches.filter((b) => b.status === statusFilter);
        }
      }

      if (showNewOnly) batches = batches.filter((b) => isNew(b.createdAt || ""));

      if (searchTerm) {
        batches = batches.filter(
          (b) =>
            (group.itemName || "").toLowerCase().includes(searchTerm) ||
            (b.batchNumber || "").toLowerCase().includes(searchTerm) ||
            (b.issuedTo || "").toLowerCase().includes(searchTerm)
        );
      }

      return { ...group, batches };
    })
    .filter((g) => g.batches.length > 0);

  const getStatusIcon = (status: IssueStatus) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4 text-amber-500" />;
      case "approved":
        return <CheckCircle className="h-4 w-4 text-emerald-500" />;
      case "rejected":
        return <XCircle className="h-4 w-4 text-red-500" />;
      case "partial_rejection":
      default:
        return <AlertTriangle className="h-4 w-4 text-orange-500" />;
    }
  };

  const getStatusBadge = (status: IssueStatus) => {
    const base = "text-xs font-medium px-2 py-1 rounded-full";
    switch (status) {
      case "pending":
        return <Badge className={cn(base, "bg-amber-100 text-amber-700")}>Pending</Badge>;
      case "approved":
        return <Badge className={cn(base, "bg-emerald-100 text-emerald-700")}>Approved</Badge>;
      case "rejected":
        return <Badge className={cn(base, "bg-red-100 text-red-700")}>Issue</Badge>;
      case "partial_rejection":
        return (
          <Badge className={cn(base, "bg-orange-100 text-orange-700")}>Partial Rejection</Badge>
        );
      default:
        return (
          <Badge variant="secondary" className={base}>
            {status}
          </Badge>
        );
    }
  };

  const getSizeLabel = (_b: Batch) => "—"; // API doesn't send per-pack size here

  // pill counts (issues = rejected + partial)
  const counts = {
    pending: summaries.reduce((a, g) => a + g.batches.filter((b) => b.status === "pending").length, 0),
    approved: summaries.reduce((a, g) => a + g.batches.filter((b) => b.status === "approved").length, 0),
    issues: summaries.reduce(
      (a, g) =>
        a + g.batches.filter((b) => b.status === "rejected" || b.status === "partial_rejection").length,
      0
    ),
    all: summaries.reduce((a, g) => a + g.batches.length, 0),
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-16 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
        <p className="mt-4 text-muted-foreground">Loading active stock...</p>
      </div>
    );
  }

  if (!summaries.length) {
    return (
      <div className="rounded-xl border border-border bg-card p-16 text-center">
        <Truck className="mx-auto mb-4 h-16 w-16 text-muted-foreground" />
        <h3 className="text-lg font-semibold">No issued/active stock found</h3>
        <p className="mt-2 text-sm text-muted-foreground">Issued/active stock will appear here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search & Filter Controls */}
      <div className="flex flex-wrap gap-4 items-center bg-card p-4 rounded-lg border">
        <div className="flex-1 min-w-64">
          <input
            type="text"
            placeholder="Search by item, batch, issued to..."
            className="w-full px-4 py-2 border border-border rounded-lg focus:ring-2 focus:ring-primary focus:border-primary bg-background"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2 bg-muted/50 rounded-lg p-1 mb-2 max-w-full md:max-w-2xl mx-auto">
          {[
            { key: "pending", label: "Pending", icon: Clock, count: counts.pending },
            { key: "approved", label: "Approved", icon: CheckCircle, count: counts.approved },
            { key: "issues", label: "Issues", icon: XCircle, count: counts.issues },
            { key: "all", label: "All", icon: Truck, count: counts.all },
          ].map((s) => {
            const Icon = s.icon as any;
            return (
              <button
                key={s.key}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all",
                  "md:px-4 md:py-2",
                  statusFilter === (s.key as any)
                    ? "bg-background shadow-sm text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                )}
                onClick={() => setStatusFilter(s.key as any)}
              >
                <Icon className="h-4 w-4" />
                {s.label}
                <Badge variant="secondary" className="text-xs">
                  {s.count}
                </Badge>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      <div className="space-y-4">
        {filteredSummaries.map((group) => {
          const isOpen = expandedGroups.has(group.itemId);
          const batches = group.batches;
          const pendingCount = batches.filter((b) => b.status === "pending").length;
          const approvedCount = batches.filter((b) => b.status === "approved").length;
          const issuesCount = batches.filter(
            (b) => b.status === "rejected" || b.status === "partial_rejection"
          ).length;

          return (
            <div key={group.itemId} className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
              {/* Group Header */}
              <div
                className="flex items-center justify-between px-6 py-4 cursor-pointer hover:bg-muted/30 transition-colors border-b border-border/50"
                onClick={() => toggleGroup(group.itemId)}
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <span className="text-muted-foreground">{isOpen ? "▼" : "▶"}</span>
                  {group.color && (
                    <div
                      className="h-3 w-3 rounded-full border-2 border-border shadow-sm flex-shrink-0"
                      style={{ backgroundColor: group.color }}
                    />
                  )}
                  <span className="font-semibold text-foreground truncate">
                    {group.itemName || "Unknown"}
                  </span>
                  <Badge className={cn("text-xs font-medium", getTypeBadgeColor(group.type))}>
                    {group.type}
                  </Badge>
                </div>

                <div className="flex items-center gap-4 flex-wrap">
                  <div className="flex gap-2">
                    {pendingCount > 0 && (
                      <Badge className="bg-amber-100 text-amber-700 text-xs">{pendingCount} pending</Badge>
                    )}
                    {approvedCount > 0 && (
                      <Badge className="bg-emerald-100 text-emerald-700 text-xs">{approvedCount} approved</Badge>
                    )}
                    {issuesCount > 0 && (
                      <Badge className="bg-red-100 text-red-700 text-xs">{issuesCount} issues</Badge>
                    )}
                  </div>

                  <span className="font-semibold text-foreground">
                    {approvedCount > 0 && group.totalQuantity > 0 ? group.totalQuantity.toLocaleString?.() : ""}
                  </span>

                  {approvedCount > 0 && group.totalQuantity > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {Object.entries(group.sizeBuckets).map(([unit, qty]) => (
                        <div key={unit} className="flex items-center gap-1">
                          <Badge variant="outline" className="text-xs whitespace-nowrap">
                            {unit}
                            <span className="font-normal">({qty})</span>
                          </Badge>
                          {isLowStock(unit, qty) && (
                            <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded bg-red-100 text-red-700 text-xs font-bold animate-pulse">
                              Low
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Expanded Table for Desktop */}
              {isOpen && (
                <>
                  <div className="bg-muted/10 hidden md:block">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-muted/50">
                          <tr>
                            <th className="px-6 py-3 text-left font-medium text-muted-foreground">Status</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Batch #</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Available</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Size</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Issued To</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Issued By</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Expiry</th>
                            <th className="px-4 py-3 text-center font-medium text-muted-foreground">Issued Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {batches.map((batch) => (
                            
                            <tr
                              key={batch.id || batch._id}
                              className={cn(
                                "hover:bg-background/80 transition-colors",
                                batch.status === "pending" && "bg-amber-50/30",
                                batch.status === "approved" && "bg-emerald-50/30",
                                (batch.status === "rejected" || batch.status === "partial_rejection") && "bg-red-50/30"
                              )}
                            >
                              <td className="px-6 py-3">
                                <div className="flex items-center gap-2">
                                  {getStatusIcon(batch.status)}
                                  {getStatusBadge(batch.status)}
                                </div>
                              </td>

                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-sm font-medium">{batch.batchNumber}</span>
                                  {isNew(batch.createdAt || "") && (
                                    <Badge className="bg-blue-100 text-blue-700 text-xs animate-pulse">NEW</Badge>
                                  )}
                                </div>
                              </td>

                              <td className="px-4 py-3">
                                {batch.status === "pending" ? (
                                  <div className="flex items-center gap-1">
                                    <span className="font-semibold">
                                      {batch.quantity} {containerLabel(batch.quantity, batch.unit, batch.entryMode)}
                                    </span>
                                    <span className="text-muted-foreground text-sm">(New Issued)</span>
                                  </div>
                                ) : (
                                  <div className="leading-tight">
                                    <span className="font-semibold">
                                      {(batch.available ?? 0)} {batch.displayUnit || batch.unit}
                                    </span>
                                    {batch.quantity ? (
                                      <div className="text-xs text-muted-foreground">
                                        from {batch.quantity} {containerLabel(batch.quantity, batch.unit, batch.entryMode)}
                                      </div>
                                    ) : null}

                                  </div>
                                )}
                              </td>

                              <td className="px-4 py-3">
                                <Badge variant="outline" className="text-xs">{batch.sizePerUnit}{batch.displayUnit}</Badge>
                              </td>
                              <td className="px-4 py-3">
                                <span className="text-foreground">{batch.issuedTo || "—"}</span>
                              </td>
                              <td className="px-4 py-3">
                                <span className="text-muted-foreground">{batch.issuedBy || "—"}</span>
                              </td>
                              <td className="px-4 py-3">  {getExpiryStatus(batch.expiryDate)} </td>


                              <td className="px-4 py-3">
                                <div className="flex items-center justify-center gap-2">
                                  <span className="text-muted-foreground">
                                      {batch.receivedDate
                                      ? dayjs(batch.receivedDate).format("DD-MMM-YYYY, hh:mm A")
                                      : "—"}
                                  </span>

                                  {batch.status === "pending" ? (
                                    <>
                                      <Button size="sm" onClick={() => handleApprove(batch.id)}>Approve</Button>
                                      <Button size="sm" variant="outline" onClick={() => handleMarkIssue(batch)}>
                                        Mark Issue
                                      </Button>
                                    </>
                                  ) : (
                                    <span className="text-xs text-muted-foreground">
                                      {batch.status === "approved" ? (
                                        "✓ Approved"
                                      ) : (
                                        <>
                                          ⚠ Has Issues
                                          <br />
                                          {Array.isArray(batch.corrections) && batch.corrections.length > 0
                                            ? batch.corrections
                                                .filter((c) => !!c.remarks)
                                                .map((c, idx) => (
                                                  <span key={idx}>
                                                    {c.remarks}
                                                    <br />
                                                  </span>
                                                ))
                                            : (batch as any).remarks && (batch as any).remarks.trim() !== ""
                                            ? (batch as any).remarks
                                            : "—"}
                                        </>
                                      )}
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Card View - only mobile */}
                  <div className="block md:hidden space-y-2 px-1 py-2">
                    {batches.map((batch) => (
                      <div
                        key={batch.id || batch._id}
                        className={cn(
                          "rounded-lg border bg-card p-3 shadow-sm flex flex-col gap-2",
                          batch.status === "pending" && "bg-amber-50/30",
                          batch.status === "approved" && "bg-emerald-50/30",
                          (batch.status === "rejected" || batch.status === "partial_rejection") && "bg-red-50/30"
                        )}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          {getStatusIcon(batch.status)}
                          <span className="font-bold text-foreground">{batch.batchNumber}</span>
                          {isNew(batch.createdAt || "") && (
                            <Badge className="bg-blue-100 text-blue-700 text-xs animate-pulse ml-2">NEW</Badge>
                          )}
                          <span className="ml-auto">{getStatusBadge(batch.status)}</span>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                          <span>
                            <b>Qty:</b>{" "}
                            {batch.status === "pending"
                              ? `${batch.quantity} ${containerLabel(batch.quantity, batch.unit, batch.entryMode)} (New Issued)`
                              : `${batch.available ?? 0} ${batch.unit}`}
                          </span>
                          <span><b>Size:</b> {batch.sizePerUnit}</span>
                          <span><b>Issued To:</b> {batch.issuedTo || "—"}</span>
                          <span><b>By:</b> {batch.issuedBy || "—"}</span>
                          <span><b>Expiry:</b> {getExpiryStatus(batch.expiryDate || "")}</span>
                        </div>
                        {batch.status === "pending" && (
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleApprove(batch.id)}>Approve</Button>
                            <Button size="sm" variant="outline" onClick={() => handleMarkIssue(batch)}>Mark Issue</Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })}
        {total > pageSize && (
          <Pagination
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        )}
      </div>

      <MarkIssueDialog
        open={showDialog}
        onClose={() => setShowDialog(false)}
        batch={selectedBatch}
        onSubmit={handleDialogSubmit}
      />

      {filteredSummaries.length === 0 && (
        <div className="rounded-xl border border-border bg-card p-16 text-center">
          <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <h3 className="text-lg font-semibold">No items match your filters</h3>
          <p className="mt-2 text-sm text-muted-foreground">Try adjusting your search or filter criteria.</p>
        </div>
      )}
    </div>
  );
}

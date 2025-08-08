import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Truck, CheckCircle, XCircle, Clock, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {MarkIssueDialog} from "@inventory/components/MarkIssueDialog";
import { fetchLabActiveStock, approveStockIssue, rejectStockIssue } from "@inventory/api/labActiveStockApi"; // <-- Update this path if needed
import {getExpiryStatus} from "@inventory/util/expiryHelpers";
import {getVolumeDisplay} from "@inventory/util/parseVolume";
import {isNew} from "@inventory/util/isNew";
import Pagination from "@/components/Pagination";

export function getTypeBadgeColor(type: string) {
  switch (type) {
    case "Reagent/Kit":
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


function isLowStock(type, sz, qty) {
  const LIQUID_LOW_THRESHOLD = 70;   // ml threshold (set as you want)
  const UNIT_LOW_THRESHOLD = 25;      // pieces threshold (set as you want)
  // These are the types that should use ml logic
  const liquidTypes = ["reagent/kit", "chemical", "liquid", "diagnostic reagent"];

  // Defensive: always string
  const szStr = sz !== undefined && sz !== null ? String(sz) : "";
  const szLower = szStr.toLowerCase();

  // Extract numeric value, else default to 1 (so "Standard" or "" = 1)
  const szValue = szLower.match(/[0-9.]+/)
    ? parseFloat(szLower.match(/[0-9.]+/)[0])
    : 1;

  // 1. If type is in liquidTypes **and** sz contains ml/liter, then do ml check:
  if (
    liquidTypes.includes((type || "").toLowerCase()) &&
    (szLower.includes("ml") || szLower.includes("l"))
  ) {
    const totalVolume = szValue * (qty || 0);
    return totalVolume < LIQUID_LOW_THRESHOLD;
  }

  // 2. If NOT a liquid (tubes/containers/etc), just use qty threshold
  return (qty || 0) < UNIT_LOW_THRESHOLD;
}







interface Batch {
  id: string;
  _id?: string;
  itemId: string;
  itemName: string;
  batchNumber: string;
  quantity: number;
  unit: string;
  size?: string;
  status: 'pending' | 'approved' | 'rejected';
  issuedTo?: string;
  issuedBy?: string;
  receivedDate?: string;
  expiryDate?: string;
  createdAt?: string;
}

interface GroupedItem {
  itemId: string;
  itemName: string;
  color?: string;
  type: string;
  totalQuantity: number;
  sizeBuckets: Record<string, number>;
  batches: Batch[];
}

export function LabActiveStockTable() {
  const [summaries, setSummaries] = useState<GroupedItem[]>([]);
  const [expandedGroups, setExpandedGroups] = useState(new Set<string>());
  const [batchesMap, setBatchesMap] = useState<Record<string, Batch[]>>({});
  const [loading, setLoading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [showNewOnly, setShowNewOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0)

  useEffect(() => {
    reloadData();
    // eslint-disable-next-line
  }, [page, pageSize]);
  useEffect(() => {
    setPage(1);
  }, [statusFilter, showNewOnly, search]);

  async function reloadData() {
    setLoading(true);
    try {
      // 🚩🚩 THIS IS THE ONLY FETCH YOU NEED
      const res = await fetchLabActiveStock(page, pageSize);
      const groupMap = new Map<string, GroupedItem>();

      for (const batch of res.data) {
        const groupKey = String(batch.itemId).trim();
        if (!groupKey) continue;

        if (!groupMap.has(groupKey)) {
          groupMap.set(groupKey, {
            itemId: groupKey,
            itemName: batch.itemName || batch.name || "",
            color: batch.color || "",
            type: batch.type || "",
            totalQuantity: 0,
            sizeBuckets: {},
            batches: []
          });
        }

        const group = groupMap.get(groupKey)!;
        const sz = batch.size || "Standard";

        // Only count pending/approved in total
        if (batch.status === "approved" && (batch.available ?? batch.quantity ?? 0) > 0) {
          group.sizeBuckets[sz] = (group.sizeBuckets[sz] || 0) + (batch.available ?? batch.quantity ?? 0);
          group.totalQuantity += batch.available ?? batch.quantity ?? 0;
        } /*else if (batch.status === "partial_rejection" && (batch.available ?? batch.quantity ?? 0) > 0) {
          group.sizeBuckets[sz] = (group.sizeBuckets[sz] || 0) + (batch.available ?? batch.quantity ?? 0);
          group.totalQuantity += batch.available ?? batch.quantity ?? 0;
        }*/


        const batchKey = String(batch.id || batch._id || (batch.itemId + batch.batchNumber + (batch.issuedTo || "")));
        if (!group.batches.some(b => String(b.id || b._id || (b.itemId + b.batchNumber + (b.issuedTo || ""))) === batchKey)) {
          group.batches.push(batch);
        }
      }

      groupMap.forEach(group => {
        group.batches.sort((a, b) => {
          if (a.status === b.status) return 0;
          if (a.status === "pending") return -1;
          if (b.status === "pending") return 1;
          if (a.status === "approved") return -1;
          if (b.status === "approved") return 1;
          return 0;
        });
      });

      setSummaries(Array.from(groupMap.values()));
      setBatchesMap({});
      setTotal(res.total ?? 0);
      //  Only on first load or when statusFilter is 'pending'
      if (statusFilter === "pending") {
        const hasPending = Array.from(groupMap.values())
          .some(group => group.batches.some(batch => batch.status === "pending"));
        if (!hasPending) {
          setStatusFilter("approved");
        }
      }
    } finally {
      setLoading(false);
    }
  }

  function toggleGroup(itemId: string) {
    const next = new Set(expandedGroups);
    if (next.has(itemId)) {
      next.delete(itemId);
    } else {
      next.add(itemId);
      const group = summaries.find(g => g.itemId === itemId);
      if (group) setBatchesMap(m => ({ ...m, [itemId]: group.batches || [] }));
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

  // Enhanced filtering logic
  const searchTerm = search.trim().toLowerCase();
  const filteredSummaries = summaries
    .map(group => {
      let batches = (batchesMap[group.itemId] || group.batches || []);

      // Status filter
      if (statusFilter !== "all") {
        if (statusFilter === "partial_rejection") {
          batches = batches.filter(batch => batch.type === "partial_rejection");
        } else {
          batches = batches.filter(batch => batch.status === statusFilter);
        }
      }


      // Show only new
      if (showNewOnly) {
        batches = batches.filter(batch => isNew(batch.createdAt || ""));
      }

      // Search filter
      if (searchTerm) {
        batches = batches.filter(
          batch =>
            (group.itemName || "").toLowerCase().includes(searchTerm) ||
            (batch.batchNumber || "").toLowerCase().includes(searchTerm) ||
            (batch.issuedTo || "").toLowerCase().includes(searchTerm)
        );
      }

      return { ...group, batches };
    })
    .filter(group => group.batches.length > 0);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4 text-amber-500" />;
      case "approved":
        return <CheckCircle className="h-4 w-4 text-emerald-500" />;
      case "rejected":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status, type) => {
    const baseClasses = "text-xs font-medium px-2 py-1 rounded-full";
    if (type === "partial_rejection") {
      return <Badge className={cn(baseClasses, "bg-orange-100 text-orange-700")}>Partial Rejection</Badge>;
    }
    switch (status) {
      case "pending":
        return <Badge className={cn(baseClasses, "bg-amber-100 text-amber-700")}>Pending</Badge>;
      case "approved":
        return <Badge className={cn(baseClasses, "bg-emerald-100 text-emerald-700")}>Approved</Badge>;
      case "rejected":
        return <Badge className={cn(baseClasses, "bg-red-100 text-red-700")}>Issue</Badge>;
      default:
        return <Badge variant="secondary" className={baseClasses}>{status}</Badge>;
    }
  };


  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-16 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
        <p className="mt-4 text-muted-foreground">Loading active stock...</p>
      </div>
    );
  }

  if (!summaries.length) {
    return (
      <div className="rounded-xl border border-border bg-card p-16 text-center">
        <Truck className="mx-auto mb-4 h-16 w-16 text-muted-foreground" />
        <h3 className="text-lg font-semibold">No issued/active stock found</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Issued/active stock will appear here.
        </p>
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
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        {/* Status Filter Pills */}
        <div className="flex flex-wrap gap-2 bg-muted/50 rounded-lg p-1 mb-2 max-w-full md:max-w-2xl mx-auto">
          {[
            { key: "pending", label: "Pending", icon: Clock, count: summaries.reduce((acc, g) => acc + g.batches.filter(b => b.status === "pending").length, 0) },
            { key: "approved", label: "Approved", icon: CheckCircle, count: summaries.reduce((acc, g) => acc + g.batches.filter(b => b.status === "approved").length, 0) },
            { key: "rejected", label: "Issues", icon: XCircle, count: summaries.reduce((acc, g) => acc + g.batches.filter(b => b.status === "rejected").length, 0) },
            { key: "all", label: "All", icon: Truck, count: summaries.reduce((acc, g) => acc + g.batches.length, 0) }
          ].map(status => {
            const Icon = status.icon;
            return (
              <button
                key={status.key}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all",
                  "md:px-4 md:py-2",
                  statusFilter === status.key
                    ? "bg-background shadow-sm text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/50"
                )}
                onClick={() => setStatusFilter(status.key)}
              >
                <Icon className="h-4 w-4" />
                {status.label}
                <Badge variant="secondary" className="text-xs">{status.count}</Badge>
              </button>
            );
          })}
        </div>
      </div>


      {/* Results */}
      <div className="space-y-4">
        {filteredSummaries.map(group => {
          const isOpen = expandedGroups.has(group.itemId);
          const batches = group.batches;
          const pendingCount = batches.filter(b => b.status === "pending").length;
          const approvedCount = batches.filter(b => b.status === "approved").length;
          const rejectedCount = batches.filter(b => b.status === "rejected").length;

          return (
            <div key={group.itemId} className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
              {/* Group Header */}
              <div
                className="flex items-center justify-between px-6 py-4 cursor-pointer hover:bg-muted/30 transition-colors border-b border-border/50"
                onClick={() => toggleGroup(group.itemId)}
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <span className="text-muted-foreground">
                    {isOpen ? "▼" : "▶"}
                  </span>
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
                  {/* Status counts */}
                  <div className="flex gap-2">
                    {pendingCount > 0 && (
                      <Badge className="bg-amber-100 text-amber-700 text-xs">
                        {pendingCount} pending
                      </Badge>
                    )}
                    {approvedCount > 0 && (
                      <Badge className="bg-emerald-100 text-emerald-700 text-xs">
                        {approvedCount} approved
                      </Badge>
                    )}
                    {rejectedCount > 0 && (
                      <Badge className="bg-red-100 text-red-700 text-xs">
                        {rejectedCount} issues
                      </Badge>
                    )}
                  </div>

                  <span className="font-semibold text-foreground">
                    {(approvedCount > 0 && group.totalQuantity > 0) && (
                        <span className="font-semibold text-foreground">
                          {group.totalQuantity?.toLocaleString?.()}
                        </span>
                      )}
                  </span>

                 {(approvedCount > 0 && group.totalQuantity > 0) && (
                  <div className="flex flex-wrap gap-1">
                    {group.sizeBuckets && Object.entries(group.sizeBuckets).map(([sz, qty]) => {
                      const isLiquid = sz.toLowerCase().includes("ml") || sz.toLowerCase().includes("l");
                      //console.log("isLiquid", isLiquid);
                      return (
                        <div key={sz} className="flex items-center gap-1">
                          <Badge variant="outline" className="text-xs whitespace-nowrap">
                            {sz}
                            <span className="font-normal">({qty})</span>
                          </Badge>
                          {isLowStock(group.type, sz, qty) && (
                                  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded bg-red-100 text-red-700 text-xs font-bold animate-pulse">
                                    Low
                                  </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                 )}
                </div>
              </div>

              {/* Expanded Table for Desktop */}
              {isOpen && (
                <>
                  {/* Table View - only desktop */}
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
                            <th className="px-4 py-3 text-center font-medium text-muted-foreground">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {batches.map(batch => (
                            <tr
                              key={batch.id || batch._id}
                              className={cn(
                                "hover:bg-background/80 transition-colors",
                                batch.status === "pending" && "bg-amber-50/30",
                                batch.status === "approved" && "bg-emerald-50/30",
                                batch.status === "rejected" && "bg-red-50/30"
                              )}
                            >
                              <td className="px-6 py-3">
                                <div className="flex items-center gap-2">
                                  {getStatusIcon(batch.status)}
                                  {getStatusBadge(batch.status, batch.type)}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-sm font-medium">
                                    {batch.batchNumber}
                                  </span>
                                  {isNew(batch.createdAt || "") && (
                                    <Badge className="bg-blue-100 text-blue-700 text-xs animate-pulse">
                                      NEW
                                    </Badge>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                {batch.status === "pending" ? (
                                  <div className="flex items-center gap-1">
                                    <span className="font-semibold">{batch.quantity}</span>
                                    <span className="text-muted-foreground text-sm">(New Issued)</span>
                                  </div>
                                ) : (
                                  getVolumeDisplay({
                                    quantity: batch.available ?? batch.quantity,
                                    size: batch.size,
                                    unit: batch.unit,
                                    itemType: batch.type?.toLowerCase().includes('kit') ? 'kit' :
                                             batch.type?.toLowerCase().includes('sample') ? 'sample-collection' :
                                             'reagent'
                                  })
                                )}
                              </td>
                              <td className="px-4 py-3">
                                {batch.size ? (
                                  <Badge variant="outline" className="text-xs">{batch.size}</Badge>
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <span className="text-foreground">{batch.issuedTo || "—"}</span>
                              </td>
                              <td className="px-4 py-3">
                                <span className="text-muted-foreground">{batch.issuedBy || "—"}</span>
                              </td>
                              <td className="px-4 py-3">
                                {getExpiryStatus(batch.expiryDate || "")}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center justify-center gap-2">
                                  {batch.status === "pending" ? (
                                    <>
                                      <Button size="sm" onClick={() => handleApprove(batch.id)}>
                                        Approve
                                      </Button>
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
                                            ? batch.corrections.filter(c => !!c.remarks).map((c, idx) => (
                                                <span key={idx}>
                                                  {c.remarks}
                                                  <br />
                                                </span>
                                              ))
                                            : (batch.remarks && batch.remarks.trim() !== "" ? batch.remarks : "—")}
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
                    {batches.map(batch => (
                      <div key={batch.id || batch._id} className={cn(
                        "rounded-lg border bg-card p-3 shadow-sm flex flex-col gap-2",
                        batch.status === "pending" && "bg-amber-50/30",
                        batch.status === "approved" && "bg-emerald-50/30",
                        batch.status === "rejected" && "bg-red-50/30"
                      )}>
                        <div className="flex items-center gap-2 mb-1">
                          {getStatusIcon(batch.status)}
                          <span className="font-bold text-foreground">
                            {batch.batchNumber}
                          </span>
                          {isNew(batch.createdAt || "") && (
                            <Badge className="bg-blue-100 text-blue-700 text-xs animate-pulse ml-2">
                              NEW
                            </Badge>
                          )}
                          <span className="ml-auto">{getStatusBadge(batch.status, batch.type)}</span>
                        </div>
                        <div className="flex flex-wrap gap-2 text-xs">
                          <span><b>Qty:</b>
                          {batch.status === "pending"
                             ? `${batch.quantity} (New Issued)`
                             : batch.available ?? batch.quantity
                          }
                          {batch.unit}</span>
                          <span><b>Size:</b> {batch.size || "—"}</span>
                          <span><b>Issued To:</b> {batch.issuedTo || "—"}</span>
                          <span><b>By:</b> {batch.issuedBy || "—"}</span>
                          <span><b>Expiry:</b> {getExpiryStatus(batch.expiryDate || "")}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {batch.status === "pending" ? (
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => handleApprove(batch.id)}>Approve</Button>
                              <Button size="sm" variant="outline" onClick={() => handleMarkIssue(batch)}>Mark Issue</Button>
                            </div>
                          ) : (
                            <>

                            </>


                          )}
                        </div>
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
          <p className="mt-2 text-sm text-muted-foreground">
            Try adjusting your search or filter criteria.
          </p>
        </div>
      )}
    </div>
  );
}

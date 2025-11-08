import { useMemo, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InventoryTable } from "@inventory/components/InventoryTable";
import { InventoryBatchTable } from "@inventory/components/InventoryBatchTable";
import IssuedStockTable from "@inventory/components/IssuedStockTable";
import { AddInventoryItemDialog } from "@inventory/components/AddInventoryItemDialog";
import { AddBatchDialog } from "@inventory/components/AddBatchDialog";
import { IssueStockDialog } from "@inventory/components/IssueStockDialog";
import { LabflowInventoryItemsDialog } from "@/labflow-admin/labflow-inventoryitems/components/labflowInventoryItemsTable";
import { Package, Plus } from "lucide-react";
import {
  fetchInventoryStocks, fetchGroupedInventoryStock, fetchBatchesByItem,
  addInventoryStock, updateInventoryStock, deleteInventoryStock
} from "@inventory/api/stock";
import { fetchInventoryItems } from "@inventory/api/inventoryApi";
import { issueStock, fetchIssuedStocks, addIssuedStockCorrection } from "@inventory/api/stockIssue";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { importInventoryItem, fetchImportedBuiltinItemIds, deleteInventoryItem } from "@inventory/api/inventoryApi";
import Pagination from "@/components/Pagination";
import { usePaginatedData } from "@/hooks/usePaginatedData";
import { LabActiveStockTable } from "@inventory/components/LabActiveStockTable";
import { fetchLabActiveStock, approveStockIssue, rejectStockIssue } from "@inventory/api/labActiveStockApi";
import { MarkIssueDialog } from "@inventory/components/MarkIssueDialog";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { TooltipWrapper } from "@/components/ui/tooltip";
import { useLocation } from "react-router-dom";


// --- Robust helper: consistent error toast ---
function showErrorToast(title, err) {
  toast({
    title,
    description:
      err?.response?.data?.message
        ? Array.isArray(err.response.data.message)
          ? err.response.data.message.join(", ")
          : err.response.data.message
        : err?.message || "Unknown error",
    variant: "destructive",
  });
}

// --- Robust helper: unique batch/item keys ---
function getBatchKey(batch) {
  return batch.id || batch._id || `${batch.itemId}_${batch.batchNumber}_${batch.issuedTo || ""}`;
}

function groupLabActiveStock(data) {
  const groupMap = new Map();
  for (const batch of data) {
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
    const group = groupMap.get(groupKey);
    const sz = batch.size || "Standard";
    group.sizeBuckets[sz] = (group.sizeBuckets[sz] || 0) + (batch.quantity || 0);
    group.totalQuantity += batch.quantity || 0;
    const batchKey = getBatchKey(batch);
    if (!group.batches.some(
      b => getBatchKey(b) === batchKey
    )) {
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
  return Array.from(groupMap.values());
}

export default function Inventory() {
  const location = useLocation(); // ✅ Get current location
  const [activeTab, setActiveTab] = useState(null);

  const [editItem, setEditItem] = useState(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null });
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [groupSummaries, setGroupSummaries] = useState([]);
  const [batchesMap, setBatchesMap] = useState({});
  const [expandedGroups, setExpandedGroups] = useState(new Set());
  const [groupPage, setGroupPage] = useState(1);
  const [groupPageSize, setGroupPageSize] = useState(10);
  const [groupTotal, setGroupTotal] = useState(0);
  const [stockSearch, setStockSearch] = useState("");


  const [editBatch, setEditBatch] = useState(null);
  const [isBatchDialogOpen, setIsBatchDialogOpen] = useState(false);

  const [deleteBatchDialog, setDeleteBatchDialog] = useState({ open: false, batch: null });
  const [deleteBatchLoading, setDeleteBatchLoading] = useState(false);

  const [showIssueDialog, setShowIssueDialog] = useState(false);
  const [batchToIssue, setBatchToIssue] = useState(null);

  // Lab Active Stock
  const [activeStock, setActiveStock] = useState([]);
  const [activeStockLoading, setActiveStockLoading] = useState(false);
  const [activeBatchesMap, setActiveBatchesMap] = useState({});
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);

  // Double-action loading for robustness
  const [actionLoading, setActionLoading] = useState(false);
  // labflowInventoryItemsTable
  const [showLabflowInventoryDialog, setShowLabflowInventoryDialog] = useState(false);
  const [importedItemIds, setImportedItemIds] = useState<string[]>([]);

  const { user: currentUser, token } = useAuth();

  useEffect(() => {
    const hash = location.hash.replace('#', '');

    // All possible tabs user might have access to based on permission
    const availableTabs = [];
    if (currentUser?.role?.permissions?.includes("check_lab_items")) availableTabs.push("items");
    if (currentUser?.role?.permissions?.includes("check_stock")) availableTabs.push("stock");
    if (currentUser?.role?.permissions?.includes("check_log")) availableTabs.push("issued");
    if (currentUser?.role?.permissions?.includes("check_active_stock")) availableTabs.push("active");

    if (hash && availableTabs.includes(hash)) {
      setActiveTab(hash); // If URL has #stock/#issued etc.
    } else if (!activeTab) {
      setActiveTab(availableTabs[0] || null); // First available tab
    }
  }, [location.hash, currentUser]);



  // --- Pagination & filter hook for items ---
  const {
    data: inventoryItems,
    page: itemPage,
    setPage: setItemPage,
    pageSize: itemPageSize,
    setPageSize: setItemPageSize,
    total: itemTotal,
    filters,
    setFilters,
    loading: itemLoading,
    error: itemError,
    reload: reloadItems,
  } = usePaginatedData(
    (page, pageSize, filters) =>
      fetchInventoryItems(
        page,
        pageSize,
        filters.search || "",
        filters.category || "all",
        token
      ),
    { pageSize: 10, filters: { search: "", category: "all" } }
  );

  // --- Pagination & filter hook for stock issue ---
  const {
    data: issuedStocks,
    page: issuedPage,
    setPage: setIssuedPage,
    pageSize: issuedPageSize,
    setPageSize: setIssuedPageSize,
    total: issuedTotal,
    loading: issuedLoading,
    error: issuedError,
    reload: reloadIssued,
  } = usePaginatedData(
    (page, pageSize) => fetchIssuedStocks(page, pageSize, token),
    { pageSize: 10 }
  );

  // --- Initial load for batches & issued stocks ---
  useEffect(() => {
    let aborted = false;
    async function loadGroups() {
      try {
        const result = await fetchGroupedInventoryStock(groupPage, groupPageSize, stockSearch);
        if (aborted) return;
        setGroupSummaries(result.data);
        setGroupTotal(result.total);
      } catch (err) {
        if (aborted) return;
        showErrorToast("Error", err);
      }
    }
    loadGroups();
    return () => { aborted = true; };
  }, [groupPage, groupPageSize, stockSearch]);

  // --- Lab Active Stock with async safety ---
  useEffect(() => {
    let aborted = false;
    if (activeTab === "active") {
      setActiveStockLoading(true);
      fetchLabActiveStock()
        .then(res => {
          if (aborted) return;
          const seen = new Set();
          const unique = [];
          for (const item of res.data) {
            if (!seen.has(item.id)) {
              unique.push(item);
              seen.add(item.id);
            }
          }
          const grouped = groupLabActiveStock(unique);
          const groupedSorted = grouped.sort((a, b) =>
            (a.itemName || a.name || "").localeCompare(b.itemName || b.name || "")
          );
          setActiveStock(groupedSorted);
        })
        .catch((err) => {
          if (aborted) return;
          setActiveStock([]);
          showErrorToast("Failed to load active stock", err);
        })
        .finally(() => { if (!aborted) setActiveStockLoading(false); });
    }
    return () => { aborted = true; };
  }, [activeTab]);

  // --- Robust: Reset dialogs and expandedGroups on tab change ---
  useEffect(() => {
    setShowIssueDialog(false);
    setBatchToIssue(null);
    setShowReportDialog(false);
    setSelectedBatch(null);
    setExpandedGroups(new Set());
    if (activeTab === "active") {
      setActiveBatchesMap({});
    }
    if (activeTab === "stock") {
      setBatchesMap({});
    }
  }, [activeTab]);

  // Approve/Reject: Prevent double submit
  const handleApproveActiveBatch = async (id) => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      await approveStockIssue(id);
      toast({ title: "Stock approved" });
      setActiveStockLoading(true);
      const res = await fetchLabActiveStock();
      setExpandedGroups(new Set());
      setActiveBatchesMap({});
      const seen = new Set();
      const unique = [];
      for (const item of res.data) {
        if (!seen.has(item.id)) {
          unique.push(item);
          seen.add(item.id);
        }
      }
      const grouped = groupLabActiveStock(unique);
      const groupedSorted = grouped.sort((a, b) =>
        (a.itemName || a.name || "").localeCompare(b.itemName || b.name || "")
      );
      setActiveStock(groupedSorted);
    } catch (e) {
      showErrorToast("Approve failed", e);
    } finally {
      setActiveStockLoading(false);
      setActionLoading(false);
    }
  };

  const handleRejectActiveBatch = async (id) => {
    if (actionLoading) return;
    setActionLoading(true);
    try {
      await rejectStockIssue(id);
      toast({ title: "Stock rejected" });
      setActiveStockLoading(true);
      const res = await fetchLabActiveStock();
      setExpandedGroups(new Set());
      setActiveBatchesMap({});
      const seen = new Set();
      const unique = [];
      for (const item of res.data) {
        if (!seen.has(item.id)) {
          unique.push(item);
          seen.add(item.id);
        }
      }
      const grouped = groupLabActiveStock(unique);
      const groupedSorted = grouped.sort((a, b) =>
        (a.itemName || a.name || "").localeCompare(b.itemName || b.name || "")
      );
      setActiveStock(groupedSorted);
    } catch (e) {
      if (e?.response?.status === 409) {
        showErrorToast("Already processed", e);
      } else {
        showErrorToast("Error", e);
      }
    } finally {
      setActiveStockLoading(false);
      setActionLoading(false);
    }
  };

  // Helper to reload only group summaries
  const reloadGroupSummaries = async () => {
    try {
      const sums = await fetchGroupedInventoryStock(groupPage, groupPageSize);
      setGroupSummaries(sums.data);
      setGroupTotal(sums.total);
    } catch (err) {
      showErrorToast("Failed to reload group summaries", err);
    }
  };

  // Toggle expand and fetch first page of batches
  const toggleGroup = async (itemId) => {
    const next = new Set(expandedGroups);
    if (next.has(itemId)) {
      next.delete(itemId);
    } else {
      next.add(itemId);
      if (activeTab === "stock" && !batchesMap[itemId]) {
        const data = await fetchBatchesByItem(itemId);
        setBatchesMap(m => ({ ...m, [itemId]: data.batches }));
      }
      if (activeTab === "active" && !activeBatchesMap[itemId]) {
        const group = activeStock.find(g => g.itemId === itemId);
        if (group) {
          setActiveBatchesMap(m => ({ ...m, [itemId]: group.batches || [] }));
        }
      }
    }
    setExpandedGroups(next);
  };

  const loadMore = (itemId) => async () => {
    const existing = batchesMap[itemId] || [];
    const last = existing[existing.length - 1];
    if (!last?._id) return;
    const cursor = `${last.receivedDate}|${last._id}`;
    const chunk = await fetchBatchesByItem(itemId, cursor);
    setBatchesMap(m => ({
      ...m,
      [itemId]: [...existing, ...(chunk.batches || [])],
    }));
  };

  const handleAddBatchClick = () => {
    setEditBatch(null);
    setIsBatchDialogOpen(true);
  };
  const handleEditBatch = (batch) => {
    setEditBatch(batch);
    setIsBatchDialogOpen(true);
  };
  const handleBatchDialogClose = () => {
    setIsBatchDialogOpen(false);
    setEditBatch(null);
  };
  const handleBatchDialogSubmit = async (data) => {
    try {
      if (editBatch && (editBatch._id || editBatch.id)) {
        await updateInventoryStock(editBatch._id || editBatch.id, data);
        toast({ title: "Batch updated" });
      } else {
        await addInventoryStock(data);
        toast({ title: "Batch added" });
      }
      handleBatchDialogClose();
      await reloadGroupSummaries();
    } catch (err) {
      showErrorToast("Batch Error", err);
    }
  };

  const handleAskDeleteBatch = (batch) => {
    setDeleteBatchDialog({ open: true, batch });
  };
  const handleDeleteBatch = async () => {
    const batch = deleteBatchDialog.batch;
    if (!batch) return;
    const batchId = batch._id || batch.id;
    setDeleteBatchLoading(true);
    try {
      await deleteInventoryStock(batchId);
      toast({ title: "Batch deleted" });
      await reloadGroupSummaries();
    } catch (err) {
      showErrorToast("Batch Delete Error", err);
    } finally {
      setDeleteBatchDialog({ open: false, batch: null });
      setDeleteBatchLoading(false);
    }
  };

  // --- ITEMS CRUD: always reload via reloadItems() ---
  const handleAddItemClick = () => {
    setEditItem(null);
    setIsAddDialogOpen(true);
  };
  const handleItemAddEdit = () => {
    reloadItems();
    setIsAddDialogOpen(false);
    setEditItem(null);
  };
  const handleItemDelete = async () => {
    if (!deleteDialog.item) return;
    setDeleteLoading(true);
    try {
      await deleteInventoryItem(deleteDialog.item._id || deleteDialog.item.id, token);
      reloadItems();
      toast({ title: "Item deleted" });
    } catch (err) {
      showErrorToast("Item Delete Error", err);
    } finally {
      setDeleteDialog({ open: false, item: null });
      setDeleteLoading(false);
    }
  };

  // Issue stock handler (unchanged)
  const handleIssueStock = async (formData) => {
    if (!batchToIssue) return;
    try {
      await issueStock({
        ...formData,
        batchId: batchToIssue.id,
        itemId: batchToIssue.itemId,
      });
      toast({ title: "Stock issued" });
      setShowIssueDialog(false);
      setBatchToIssue(null);
      await reloadGroupSummaries();
    } catch (err) {
      showErrorToast("Stock Issue Error", err);
    }
  };

  // handle handleImportItem from LabflowInventoryItemsTable
  const handleImportItem = async (item) => {
    try {
      // Prepare item object as per your schema
      const newItem = {
        name: item.name,
        type: item.type,
        category: item.category,
        unit: item.unit,
        // No labId needed, backend will extract from JWT
      };
      await importInventoryItem(item._id, token);  // <-- pass token here!
      setImportedItemIds(ids => [...ids, item._id]);
      toast({ title: "Imported!", description: `${item.name} added to your inventory.` });
      reloadItems(); // optionally reload after import
      //setShowLabflowInventoryDialog(false); // Optionally close dialog after import
    } catch (err) {
      toast({
        title: "Import failed",
        description: err?.response?.data?.message || err?.message || "Could not import item",
        variant: "destructive",
      });
    }
  };
  // Imported Items
  useEffect(() => {
    if (showLabflowInventoryDialog) {
      fetchImportedBuiltinItemIds(token).then(setImportedItemIds);
    }
  }, [showLabflowInventoryDialog, token]);

  return (
    <IfHasPermission permission="view_inventory">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <Package className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Inventory Management</h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 justify-start sm:justify-end">
            <IfHasPermission permission="add_stock">
              {(!inventoryItems || inventoryItems.length === 0) ? (
                <TooltipWrapper tooltip="Please add at least one Item first">
                  <Button disabled size="sm" className="text-xs sm:text-sm">
                    <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                    Add Stock
                  </Button>
                </TooltipWrapper>
              ) : (
                <Button onClick={handleAddBatchClick} size="sm" className="text-xs sm:text-sm">
                  <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                  Add Stock
                </Button>
              )}

            </IfHasPermission>
            <IfHasPermission permission="add_item">
              <Button onClick={handleAddItemClick} size="sm" className="text-xs sm:text-sm">
                <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                Add Item
              </Button>
            </IfHasPermission>
            <IfHasPermission permission="labflow_inventory">
              <Button variant="secondary" onClick={() => setShowLabflowInventoryDialog(true)} size="sm" className="text-xs sm:text-sm">
                Import Inventory
              </Button>
            </IfHasPermission>

          </div>
        </div>

        {/*  LabflowInventoryItemsTable  */}

        <LabflowInventoryItemsDialog
          open={showLabflowInventoryDialog}
          setOpen={setShowLabflowInventoryDialog}
          onImport={handleImportItem}
          importedItemIds={importedItemIds}
        />



        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-2 sm:grid-cols-4 gap-1 sm:gap-2 w-full">
            <IfHasPermission permission="check_active_stock">
              <TabsTrigger value="active"
                className="text-xs sm:text-sm py-2 data-[state=active]:bg-[#45b6fe] data-[state=active]:text-white data-[state=active]:shadow-sm truncate">
                Lab Active Stock</TabsTrigger>
            </IfHasPermission>
            <IfHasPermission permission="check_stock">
              <TabsTrigger value="stock"
                className="text-xs sm:text-sm py-2 data-[state=active]:bg-[#45b6fe] data-[state=active]:text-white data-[state=active]:shadow-sm truncate">
                Lab Store</TabsTrigger>
            </IfHasPermission>
            <IfHasPermission permission="check_log">
              <TabsTrigger value="issued"
                className="text-xs sm:text-sm py-2 data-[state=active]:bg-[#45b6fe] data-[state=active]:text-white data-[state=active]:shadow-sm truncate">
                Issued Items</TabsTrigger>
            </IfHasPermission>
            <IfHasPermission permission="check_lab_items">
              <TabsTrigger value="items"
                className="text-xs sm:text-sm py-2 data-[state=active]:bg-[#45b6fe] data-[state=active]:text-white data-[state=active]:shadow-sm truncate">
                My Lab Items</TabsTrigger>
            </IfHasPermission>
          </TabsList>

          {/* Items Tab */}
          <TabsContent value="items" className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
              <Input
                placeholder="Search..."
                value={filters.search || ""}
                onChange={e => {
                  setItemPage(1);
                  setFilters({ ...filters, search: e.target.value });
                }}
                className="text-sm sm:text-base"
              />
              <Select
                value={filters.category || "all"}
                onValueChange={val => {
                  setItemPage(1);
                  setFilters({ ...filters, category: val });
                }}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  {Array.from(new Set((inventoryItems || []).map(i => i.category)))
                    .filter(Boolean)
                    .map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <InventoryTable
              items={inventoryItems}
              loading={itemLoading}

              onEdit={item => { setEditItem(item); setIsAddDialogOpen(true); }}
              onDelete={item => setDeleteDialog({ open: true, item })}
            />
            {/* Robust: Empty state */}
            {!itemLoading && (!inventoryItems || inventoryItems.length === 0) && (
              <div className="text-center text-muted-foreground py-6">
                No inventory items found.
              </div>
            )}
            <Pagination
              page={itemPage}
              pageSize={itemPageSize}
              total={itemTotal}
              onPageChange={setItemPage}
              onPageSizeChange={size => {
                setItemPage(1);
                setItemPageSize(size);
              }}
              pageSizeOptions={[10, 25, 50, 100]}
            />
          </TabsContent>

          {/* Stock Tab */}
          <TabsContent value="stock" className="mt-4">
            <div className="flex gap-4 mb-4">
              <Input
                placeholder="Search item, batch, supplier..."
                value={stockSearch}
                onChange={e => {
                  setGroupPage(1); // search par page reset karo!
                  setStockSearch(e.target.value);
                }}
              />
            </div>

            <InventoryBatchTable
              summaries={Array.isArray(groupSummaries) ? groupSummaries : []}
              batchesMap={batchesMap}
              expandedGroups={expandedGroups}
              onToggleGroup={toggleGroup}
              loadMore={loadMore}
              onEditBatch={handleEditBatch}
              onDeleteBatch={handleAskDeleteBatch}
              onIssueStock={batch => {
                setBatchToIssue(
                  { ...batch, name: batch.itemName || batch.batchNumber }
                );
                setShowIssueDialog(true);
              }}
            />
            {!groupSummaries?.length && (
              <div className="text-center text-muted-foreground py-6">
                No stock found for your lab.
              </div>
            )}
            <Pagination
              page={groupPage}
              pageSize={groupPageSize}
              total={groupTotal}
              onPageChange={setGroupPage}
              onPageSizeChange={size => {
                setGroupPage(1); // reset to first page when size changes
                setGroupPageSize(size);
              }}
              pageSizeOptions={[10, 20, 50]}
            />
          </TabsContent>

          {/* Issued Tab */}
          <TabsContent value="issued" className="mt-4">
            <IssuedStockTable
              issuedStocks={issuedStocks}
              loading={issuedLoading}
              error={issuedError}
              onCorrection={async (record, correctionData) => {
                await addIssuedStockCorrection(record._id || record.id, {
                  quantity: correctionData.quantity,
                  unit: record.unit,
                  remarks: correctionData.remarks,
                  type: correctionData.type,
                });
                await reloadIssued();
                toast({ title: "Stock correction applied!", variant: "success" });
              }}
            />
            {!issuedLoading && (!issuedStocks || issuedStocks.length === 0) && (
              <div className="text-center text-muted-foreground py-6">
                No issued stock found.
              </div>
            )}
            <Pagination
              page={issuedPage}
              pageSize={issuedPageSize}
              total={issuedTotal}
              onPageChange={setIssuedPage}
              onPageSizeChange={size => {
                setIssuedPage(1); // Reset to first page when changing size
                setIssuedPageSize(size);
              }}
              pageSizeOptions={[10, 25, 50, 100]}
            />
          </TabsContent>

          {/* Lab Active Stock */}
          <TabsContent value="active" className="mt-4">
            <LabActiveStockTable
            /*summaries={activeStock}
            batchesMap={activeBatchesMap}
            expandedGroups={expandedGroups}
            onToggleGroup={toggleGroup}
            loading={activeStockLoading}
            loadMore={loadMore}
            onApprove={handleApproveActiveBatch}
            setSelectedBatch={setSelectedBatch}
            setShowReportDialog={setShowReportDialog}
            actionLoading={actionLoading}*/
            />
            {!activeStockLoading && (!activeStock || activeStock.length === 0) && (
              <div className="text-center text-muted-foreground py-6">
                No active stock found.
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Mark Issue Dialog */}
        <MarkIssueDialog
          open={showReportDialog}
          batch={selectedBatch}
          onClose={() => { setShowReportDialog(false); setSelectedBatch(null); }}
          loading={activeStockLoading}
          onSubmit={async (reason, remarks) => {
            if (!selectedBatch) return;
            if (actionLoading) return;
            setActionLoading(true);
            try {
              await rejectStockIssue(selectedBatch.id, { reason, remarks });
              toast({ title: "Issue reported", description: "Batch has been updated." });
              setShowReportDialog(false);
              setSelectedBatch(null);
              setActiveStockLoading(true);
              const res = await fetchLabActiveStock();
              const seen = new Set();
              const unique = [];
              for (const item of res.data) {
                if (!seen.has(item.id)) {
                  unique.push(item);
                  seen.add(item.id);
                }
              }
              const grouped = groupLabActiveStock(unique);
              const groupedSorted = grouped.sort((a, b) =>
                (a.itemName || a.name || "").localeCompare(b.itemName || b.name || "")
              );
              setActiveStock(groupedSorted);
            } catch (e) {
              showErrorToast("Failed to report issue", e);
            } finally {
              setActiveStockLoading(false);
              setActionLoading(false);
            }
          }}
        />

        {/* Inventory Item Add/Edit */}
        <AddInventoryItemDialog
          isOpen={isAddDialogOpen}
          onClose={() => {
            setIsAddDialogOpen(false);
            setEditItem(null);
          }}
          onAddItem={data => handleItemAddEdit(data, token)}
          onUpdateItem={data => handleItemAddEdit(data, token)}
          editItem={editItem}
          inventoryItems={inventoryItems}
        />

        {/* Add/Edit Batch dialog */}
        <AddBatchDialog
          isOpen={isBatchDialogOpen}
          onClose={handleBatchDialogClose}
          onSubmit={handleBatchDialogSubmit}
          availableItems={[]}
          editBatch={editBatch}
        />

        {/* Issue Stock */}
        <IssueStockDialog
          open={showIssueDialog}
          onClose={() => setShowIssueDialog(false)}
          onSubmit={handleIssueStock}
          batch={batchToIssue}
          currentUser={currentUser}
        />

        {/* Delete Inventory Item confirm */}
        <ConfirmDialog
          open={deleteDialog.open}
          title="Delete Item"
          description={`Delete ${deleteDialog.item?.name}?`}
          onConfirm={handleItemDelete}
          loading={deleteLoading}
          onCancel={() => setDeleteDialog({ open: false, item: null })}
        />

        {/* Delete Batch confirm */}
        <ConfirmDialog
          open={deleteBatchDialog.open}
          title="Delete Batch"
          description={`Are you sure you want to delete batch ${deleteBatchDialog.batch?.batchNumber}?`}
          onConfirm={handleDeleteBatch}
          loading={deleteBatchLoading}
          onCancel={() => setDeleteBatchDialog({ open: false, batch: null })}
        />
      </div>
    </IfHasPermission>
  );
}

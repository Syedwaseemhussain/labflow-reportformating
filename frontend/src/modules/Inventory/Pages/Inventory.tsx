import {  useMemo, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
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
import { Package, Plus } from "lucide-react";
import { fetchInventoryStocks, fetchGroupedInventoryStock, fetchBatchesByItem,
  addInventoryStock, updateInventoryStock, deleteInventoryStock
} from "@inventory/api/stock";
import { fetchInventoryItems } from "@inventory/api/inventoryApi";
import { issueStock, fetchIssuedStocks } from "@inventory/api/stockIssue";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { deleteInventoryItem } from "@inventory/api/inventoryApi";
import Pagination from "@/components/Pagination";
import { usePaginatedData } from "@/hooks/usePaginatedData";
import { LabActiveStockTable } from "@inventory/components/LabActiveStockTable";
import { fetchLabActiveStock } from "@inventory/api/labActiveStockApi";



export default function Inventory() {
  const [activeTab, setActiveTab] = useState<"items" | "stock" | "issued" | "active">("items");

  // --- Inventory items paginated state ---
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, item: null as InventoryItem | null });
  const [deleteLoading, setDeleteLoading] = useState(false);

  // --- Batch groups state ---
  const [groupSummaries, setGroupSummaries] = useState<Summary[]>([]);
  const [batchesMap, setBatchesMap] = useState<Record<string, Batch[]>>({});
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [groupPage, setGroupPage] = useState(1);
  const [groupPageSize, setGroupPageSize] = useState(10);
  const [groupTotal, setGroupTotal] = useState(0);


  // --- Add/Edit Batch dialog ---
  const [editBatch, setEditBatch] = useState<InventoryBatch | null>(null);
  const [isBatchDialogOpen, setIsBatchDialogOpen] = useState(false);

  // --- Batch delete confirmation dialog ---
  const [deleteBatchDialog, setDeleteBatchDialog] = useState({ open: false, batch: null as InventoryBatch | null });
  const [deleteBatchLoading, setDeleteBatchLoading] = useState(false);

  // --- Issued stocks state ---
  const [showIssueDialog, setShowIssueDialog] = useState(false);
  const [batchToIssue, setBatchToIssue] = useState<Batch | null>(null);

  //------------ My Lab Active Stock-------------------
  const [activeStock, setActiveStock] = useState<LabActiveStock[]>([]);
  const [activeStockLoading, setActiveStockLoading] = useState(false);
  const [activeBatchesMap, setActiveBatchesMap] = useState<Record<string, LabActiveBatch[]>>({});




  const { user: currentUser } = useAuth();

  // ---- Pagination & filter hook for items ----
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
        filters.category || "all"
      ),
    { pageSize: 10, filters: { search: "", category: "all" } }
  );

  // ---- Pagination & filter hook for stock issue ----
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
    (page, pageSize) => fetchIssuedStocks(page, pageSize),
    { pageSize: 10 }
  );


  // ---- Initial load for batches & issued stocks ----
  useEffect(() => {
    async function loadGroups() {
      try {
        const result = await fetchGroupedInventoryStock(groupPage, groupPageSize);
        console.log("API Result", result);
        setGroupSummaries(result.data);   // this is your main array for <InventoryBatchTable />
        setGroupTotal(result.total);      // total number of group items
      } catch (err) {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    }
    loadGroups();
  }, [groupPage, groupPageSize]);


    //------------------Lab Active Stock--------------

    useEffect(() => {
      if (activeTab === "active") {
        setActiveStockLoading(true);
        fetchLabActiveStock()
          .then(res => {
            // 1. Deduplicate by Stock Issue ID (unique issued record)
            const seen = new Set();
            const unique = [];
            for (const item of res.data) {
              if (!seen.has(item.id)) {
                unique.push(item);
                seen.add(item.id);
              }
            }
            // 2. Group by itemId
            function groupLabActiveStock(data) {
              const groups = {};
              for (const batch of data) {
                if (!groups[batch.itemId]) {
                  groups[batch.itemId] = {
                    itemId: batch.itemId,
                    itemName: batch.itemName || batch.name || "",
                    color: batch.color || "",
                    type: batch.type || "",
                    totalQuantity: 0,
                    sizeBuckets: {},
                    batches: []
                  };
                }
                // Size bucket logic
                const sz = batch.size || "Standard";
                groups[batch.itemId].sizeBuckets[sz] = (groups[batch.itemId].sizeBuckets[sz] || 0) + (batch.quantity || 0);
                groups[batch.itemId].totalQuantity += batch.quantity || 0;
                groups[batch.itemId].batches.push(batch); // Each batch is an issued stock row
              }
              return Object.values(groups);
            }
            const grouped = groupLabActiveStock(unique);

            // 3. Sort groups alphabetically by itemName
            const groupedSorted = grouped.sort((a, b) =>
              (a.itemName || a.name || "").localeCompare(b.itemName || b.name || "")
            );

            setActiveStock(groupedSorted);
          })
          .catch(() => {
            setActiveStock([]);
            toast({ title: "Failed to load active stock", variant: "destructive" });
          })
          .finally(() => setActiveStockLoading(false));
      }
    }, [activeTab]);

  // 2. Reset batches map on tab change (add this separately)
  useEffect(() => {
    if (activeTab === "active") {
      setActiveBatchesMap({});
    }
    if (activeTab === "stock") {
      setBatchesMap({});
    }
  }, [activeTab]);





  // Helper to reload only group summaries
  const reloadGroupSummaries = async () => {
    const sums = await fetchGroupedInventoryStock(groupPage, groupPageSize);
    setGroupSummaries(sums.data);
    setGroupTotal(sums.total);
  };


  // Toggle expand and fetch first page of batches
  const toggleGroup = async (itemId: string) => {
    const next = new Set(expandedGroups);
    if (next.has(itemId)) {
      next.delete(itemId);
    } else {
      next.add(itemId);
      if (activeTab === "stock" && !batchesMap[itemId]) {
            // Fetch inventory batches only for stock tab
            const data = await fetchBatchesByItem(itemId);
            setBatchesMap(m => ({ ...m, [itemId]: data.batches }));
      }
      if (activeTab === "active" && !activeBatchesMap[itemId]) {
            // For Lab Active Stock: Group batches from current activeStock (already fetched)
            // Find the group for this itemId and save its batches in activeBatchesMap
            const group = activeStock.find(g => g.itemId === itemId);
            if (group) {
              setActiveBatchesMap(m => ({ ...m, [itemId]: group.batches || [] }));
            }
      }
    }
    setExpandedGroups(next);
  };

  // Infinite loader: fetch more batches for a group
  const loadMore = (itemId: string) => async () => {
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

  // Add/Edit Batch handlers (single dialog)
  const handleAddBatchClick = () => {
    setEditBatch(null);
    setIsBatchDialogOpen(true);
  };

  const handleEditBatch = (batch: InventoryBatch) => {
    setEditBatch(batch);
    setIsBatchDialogOpen(true);
  };

  const handleBatchDialogClose = () => {
    setIsBatchDialogOpen(false);
    setEditBatch(null);
  };

  // Unified submit for both add and edit
  const handleBatchDialogSubmit = async (data: InventoryBatch) => {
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
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.response?.data?.message
          ? Array.isArray(err.response.data.message)
            ? err.response.data.message.join(", ")
            : err.response.data.message
          : err.message || "Failed to apply correction",
        variant: "destructive",
      });
    }
  };

  // Delete batch dialog
  const handleAskDeleteBatch = (batch: InventoryBatch) => {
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
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.response?.data?.message
          ? Array.isArray(err.response.data.message)
            ? err.response.data.message.join(", ")
            : err.response.data.message
          : err.message || "Failed to apply correction",
        variant: "destructive",
      });
    } finally {
      setDeleteBatchDialog({ open: false, batch: null });
      setDeleteBatchLoading(false);
    }
  };

  // Item Add/Edit/Delete handlers for Items tab (paginated)
  const handleAddItemClick = () => {
    setEditItem(null);
    setIsAddDialogOpen(true);
  };

  // --- ITEMS CRUD: always reload via reloadItems() ---
  const handleItemAddEdit = () => {
    reloadItems();
    setIsAddDialogOpen(false);
    setEditItem(null);
  };

  const handleItemDelete = async () => {
    if (!deleteDialog.item) return;
    setDeleteLoading(true);
    try {
      await deleteInventoryItem(deleteDialog.item._id || deleteDialog.item.id);
      reloadItems();
      toast({ title: "Item deleted" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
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
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        "Failed to issue stock";
      toast({
        title: "Error",
        description: msg,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <Package className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Inventory Management</h1>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleAddBatchClick}>
            <Plus /> Add Stock
          </Button>
          <Button onClick={handleAddItemClick}>
            <Plus /> Add Item
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-4">

          <TabsTrigger value="active">Lab Active Stock</TabsTrigger>
          <TabsTrigger value="stock">My Lab Stock</TabsTrigger>
          <TabsTrigger value="issued">Issued Items</TabsTrigger>
          <TabsTrigger value="items">My Lab Items</TabsTrigger>
        </TabsList>

        {/* Items Tab */}
        <TabsContent value="items" className="mt-4">
          <div className="flex gap-4 mb-4">
            <Input
              placeholder="Search..."
              value={filters.search || ""}
              onChange={e => {
                setItemPage(1);
                setFilters({ ...filters, search: e.target.value });
              }}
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
              // Call your backend API to submit correction
              await addIssuedStockCorrection(record.id, {
                quantity: correctionData.quantity,
                unit: record.unit,
                remarks: correctionData.remarks,
                type: correctionData.type,
              });
              await reloadIssued(); // <- reload paginated data from parent
              toast({ title: "Stock correction applied!", variant: "success" });
            }}
          />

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

            {/*----------------------------- Lab Active Stock--------------------------------- */}
        <TabsContent value="active" className="mt-4">
           <LabActiveStockTable
             summaries={activeStock}      // array of items/groups
             batchesMap={activeBatchesMap}             // empty ya grouping wala object
             expandedGroups={expandedGroups}   // empty set ya jo logic hai
             onToggleGroup={toggleGroup}
             loading={activeStockLoading}
             loadMore={loadMore}
           />

        </TabsContent>
      </Tabs>



      {/* Inventory Item Add/Edit */}
      <AddInventoryItemDialog
        isOpen={isAddDialogOpen}
        onClose={() => {
          setIsAddDialogOpen(false);
          setEditItem(null);
        }}
        onAddItem={handleItemAddEdit}
        onUpdateItem={handleItemAddEdit}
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
  );
}

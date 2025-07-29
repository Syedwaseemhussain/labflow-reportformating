import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";

interface InventoryBatch {
  batchId: string;
  batchNo: string;
  available: number;
  expiry?: string;
}
interface InventoryItem {
  itemId: string;
  name: string;
  unit: string;
  required?: number;
  batches?: InventoryBatch[]; // may be undefined
}

interface InventoryItemSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectItem: (item: InventoryItem, quantity: number, batch: InventoryBatch) => void;
  items: InventoryItem[]; // <-- yahan parent se itemSelector pass hoga
  usedItems?: { inventoryId: string; batchId: string }[];
}

export function InventoryItemSelector({
  isOpen,
  onClose,
  onSelectItem,
  items = [],
  usedItems = [],
}: InventoryItemSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  // Filter items based on search
  const filteredItems = items.filter((item) =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Helper to always get batches as array (safe)
  const getBatches = (item: InventoryItem | null) =>
    Array.isArray(item?.batches) ? item.batches : [];

  // On item select, set batch id to first batch (safe)
  const handleSelectItem = (item: InventoryItem) => {
    setSelectedItem(item);
    const batches = getBatches(item);
    if (batches.length > 0) {
      setSelectedBatchId(batches[0].batchId);
    } else {
      setSelectedBatchId(null);
    }
    setQuantity(1);
  };

  // Add to main form
  const handleAdd = () => {
    if (selectedItem && selectedBatchId) {
      const batches = getBatches(selectedItem);
      const batch = batches.find((b) => b.batchId === selectedBatchId);
      if (batch && quantity > 0 && quantity <= batch.available) {
        if (
          usedItems.some(
            (used) =>
              used.inventoryId === selectedItem.itemId &&
              used.batchId === batch.batchId
          )
        ) {
          alert("This batch is already added.");
          return;
        }
        onSelectItem(
          {
            ...selectedItem,
            batchId: batch.batchId,
            batchNo: batch.batchNo,
            batches,
          },
          quantity,
          batch
        );
        setSelectedItem(null);
        setSelectedBatchId(null);
        setQuantity(1);
        setSearchTerm("");
      }
    }
  };

  // When close
  const handleClose = () => {
    setSelectedItem(null);
    setSelectedBatchId(null);
    setQuantity(1);
    setSearchTerm("");
    onClose();
  };

  // Always get batchList safely
  const batchList = getBatches(selectedItem);
  const selectedBatch = batchList.find((b) => b.batchId === selectedBatchId);

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Select Inventory Item</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          {/* Items List */}
          <div className="grid gap-3 max-h-80 overflow-y-auto">
            {filteredItems.length === 0 && (
              <div className="p-4 text-center text-muted-foreground">
                No items found.
              </div>
            )}
            {filteredItems.map((item) => {
              const batches = getBatches(item);
              // Disable if all batches used
              const allBatchesUsed =
                usedItems.length &&
                batches.every((b) =>
                  usedItems.some(
                    (used) =>
                      used.inventoryId === item.itemId &&
                      used.batchId === b.batchId
                  )
                );
              return (
                <div
                  key={item.itemId}
                  className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                    selectedItem?.itemId === item.itemId
                      ? "border-primary bg-primary/5"
                      : allBatchesUsed
                      ? "border-border bg-muted text-muted-foreground cursor-not-allowed opacity-60"
                      : "border-border hover:bg-muted/50"
                  }`}
                  onClick={() => !allBatchesUsed && handleSelectItem(item)}
                >
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="font-mono">
                      {item.itemId}
                    </Badge>
                    <div className="font-medium">{item.name}</div>
                    <div className="ml-auto text-xs">{item.unit}</div>
                    <div className="ml-2 text-xs text-blue-700">
                      Batches: {batches.length}
                    </div>
                  </div>
                  {allBatchesUsed && (
                    <div className="text-xs text-red-500 mt-1">
                      All batches already added
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {/* Batch and Quantity */}
          {selectedItem && (
            <div className="border-t pt-4 space-y-4">
              {/* Batch Select */}
              <div className="space-y-2">
                <Label>Select Batch</Label>
                <Select
                  value={selectedBatchId ?? ""}
                  onValueChange={(batchId) => {
                    setSelectedBatchId(batchId);
                    setQuantity(1);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Batch #" />
                  </SelectTrigger>
                  <SelectContent>
                    {batchList.map((batch) => {
                      const isUsed =
                        usedItems.some(
                          (used) =>
                            used.inventoryId === selectedItem.itemId &&
                            used.batchId === batch.batchId
                        );
                      return (
                        <SelectItem
                          key={batch.batchId}
                          value={batch.batchId}
                          disabled={isUsed}
                        >
                          {batch.batchNo} (Avail: {batch.available}){" "}
                          {isUsed && "- Already Added"}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              {/* Quantity Input */}
              {selectedBatch && (
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity to Use</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    max={selectedBatch.available}
                    value={quantity}
                    onChange={(e) =>
                      setQuantity(
                        Math.max(
                          1,
                          Math.min(selectedBatch.available, parseInt(e.target.value) || 1)
                        )
                      )
                    }
                  />
                  <div className="text-xs text-muted-foreground">
                    Max available: {selectedBatch.available} {selectedItem.unit}
                  </div>
                </div>
              )}
            </div>
          )}
          {/* Actions */}
          <div className="flex justify-end gap-3 border-t pt-4">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              onClick={handleAdd}
              disabled={
                !selectedItem ||
                !selectedBatchId ||
                quantity < 1 ||
                (selectedBatch && quantity > selectedBatch.available) ||
                (selectedBatch &&
                  usedItems.some(
                    (used) =>
                      used.inventoryId === selectedItem.itemId &&
                      used.batchId === selectedBatch.batchId
                  ))
              }
            >
              Add Item
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

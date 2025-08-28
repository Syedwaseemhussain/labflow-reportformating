import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Search, Loader } from "lucide-react";
import { fetchGroupedAvailableStock } from "@sample-collection/api/sampleCollectionApi";

interface InventoryBatch {
  _id: string;
  batchId: string;
  batchNo: string;
  available: number;
  expiry?: string;
  unit?: string;
  size?: number | string;
  issuanceId?: string;
}

interface InventoryItem {
  itemId: string;
  name: string;
  unit: string;
  type?: string;
  required?: number;
  batches?: InventoryBatch[];
}

interface InventoryItemSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectItem: (
    item: InventoryItem,
    quantity: number,
    batch: InventoryBatch
  ) => void;
  items: InventoryItem[];
  usedItems?: { inventoryId: string; batchId: string; issuanceId?: string }[];
  allowedTypes?: string[];
}

export function InventoryItemSelector({
  isOpen,
  onClose,
  onSelectItem,
  items,
  usedItems = [],
  allowedTypes = [],
}: InventoryItemSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [selectedBatchKey, setSelectedBatchKey] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [availableItems, setAvailableItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  const allowedTypesLower = allowedTypes.map((t) => t.toLowerCase());
  const sourceItems = (items && items.length > 0) ? items : availableItems;

  // 1. Composite key banate hain - always unique
  /*const getBatchKey = (b) =>
    b._id ? String(b._id) : b.issuanceId ? `${b.batchId}|${b.issuanceId}` : `${b.batchId}|NOISSUANCE`;*/
  const getBatchKey = (b, idx) => b._id || b.issuanceId || `${b.batchId}|${idx}`;






  // 2. Remove duplicate batches per key
  function uniqueBatches(batches: InventoryBatch[] = []) {
    const seen = new Set();
    return (batches || []).filter((b, idx) => {
      const key = getBatchKey(b, idx);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // 3. Used batch check (issuance-aware)
  const isBatchUsed = (invId: string, b: InventoryBatch) => {
    const key = getBatchKey(b);
    return usedItems.some(u => u.inventoryId === invId && u.issuanceId === b.issuanceId);
  };


  // 4. Filter items
  const filteredItems = useMemo(() => {
    return (sourceItems || [])
      .filter(item =>
        (allowedTypes.length === 0 ||
          allowedTypesLower.includes((item.type || "").toLowerCase()))
      )
      .filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
        const hasAvailableBatches = uniqueBatches(item.batches).some(batch =>
          batch.available > 0 && !isBatchUsed(item.itemId, batch)
        );
        return matchesSearch && !!hasAvailableBatches;
      });
  }, [sourceItems, allowedTypesLower, searchTerm, usedItems]);

  useEffect(() => {
    if (!isOpen) return;
    if (items && items.length > 0) return;
    const loadAvailableStock = async () => {
      setLoading(true);
      try {
        const data = await fetchGroupedAvailableStock();
        setAvailableItems(data || []);
      } catch (error) {
        console.error("Failed to load inventory:", error);
      } finally {
        setLoading(false);
      }
    };
    loadAvailableStock();
  }, [isOpen, items]);

  // Item select → auto-select pehli available batch
  const handleSelectItem = (item: InventoryItem) => {
  setSelectedItem(item);
  const batches = item.batches || [];
  const firstIdx = batches.findIndex(b => b.available > 0 && !isBatchUsed(item.itemId, b));
  setSelectedBatchKey(firstIdx !== -1 ? getBatchKey(batches[firstIdx], firstIdx) : null);
  setQuantity(1);
};


  const selectedBatch = useMemo(() => {
    if (!selectedItem || !selectedBatchKey) return undefined;
    return uniqueBatches(selectedItem.batches).find((b, idx) => getBatchKey(b, idx)  === selectedBatchKey);
  }, [selectedItem, selectedBatchKey]);

  const handleAddItem = () => {
    if (!selectedItem || !selectedBatch) return;
    onSelectItem(selectedItem, quantity, selectedBatch);
    setSelectedItem(null);
    setSelectedBatchKey(null);
    setQuantity(1);
    setSearchTerm("");
  };

  useEffect(() => {
    if (!isOpen) {
      setSelectedItem(null);
      setSelectedBatchKey(null);
      setQuantity(1);
      setSearchTerm("");
    }
  }, [isOpen]);

  if (loading) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent>
          <div className="flex justify-center py-8">
            <Loader className="h-8 w-8" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }
//console.log("Batches:", selectedItem?.batches);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Select Inventory Item</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4" />
            <Input
              placeholder="Search items..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Items */}
          <div className="border rounded-lg p-2 max-h-64 overflow-y-auto">
            {filteredItems.length === 0 ? (
              <div className="text-center py-4 text-sm text-muted-foreground">
                {searchTerm ? "No matching items found" : "No available inventory items"}
              </div>
            ) : (
              filteredItems.map(item => (
                <div
                  key={item.itemId}
                  className={`p-3 rounded-md cursor-pointer hover:bg-accent ${
                    selectedItem?.itemId === item.itemId ? "bg-accent" : ""
                  }`}
                  onClick={() => handleSelectItem(item)}
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{item.itemId.slice(-5)}</Badge>
                    <span className="font-medium">{item.name}</span>
                    <span className="text-xs ml-auto">{item.unit}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Batch / Issuance selection */}
          {selectedItem && (
            <div className="space-y-3">
              <Select
                value={selectedBatchKey || ""}
                onValueChange={setSelectedBatchKey}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select batch" />
                </SelectTrigger>
                <SelectContent>
                  {uniqueBatches(selectedItem.batches)
                    .filter(b => b.available > 0 && !isBatchUsed(selectedItem.itemId, b))
                    .map((b,idx) => {
                      const key = getBatchKey(b, idx);
                      const right = [];
                      if (b.size) right.push(`(${b.size})`);
                      else if (b.unit) right.push(`(${b.unit})`);
                      if (b.expiry) right.push(`Exp: ${new Date(b.expiry).toLocaleDateString()}`);
                      if (b.issuanceId) right.push(`Iss:${b.issuanceId.slice(-6)}`);
                      return (
                        <SelectItem key={key} value={key}>
                          {b.batchNo} • Avail: {b.available} {b.unit || ""}
                          {right.length ? ` — ${right.join(" • ")}` : ""}
                        </SelectItem>
                      );
                    })}
                </SelectContent>
              </Select> 

              {/* Quantity */}
              {selectedBatchKey && selectedBatch && (
                <div>
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    min={1}
                    max={selectedBatch?.available || 1}
                    value={quantity}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value));
                      const max = selectedBatch?.available || 1;
                      setQuantity(Math.min(val, max));
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleAddItem}
              disabled={
                !selectedItem ||
                !selectedBatchKey ||
                !selectedBatch ||
                quantity < 1 ||
                (selectedBatch?.available || 0) < quantity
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

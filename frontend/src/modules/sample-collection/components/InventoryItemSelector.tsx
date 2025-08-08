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
import { Search,Loader } from "lucide-react";
import { fetchGroupedAvailableStock } from "@sample-collection/api/sampleCollectionApi";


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
  usedItems?: { inventoryId: string; batchId: string }[];
  allowedTypes?: string[];
}

export function InventoryItemSelector({
  isOpen,
  onClose,
  onSelectItem,
  usedItems = [],
  allowedTypes = [],
}: InventoryItemSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [availableItems, setAvailableItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(false);


   const allowedTypesLower = allowedTypes.map(t => t.toLowerCase());
  // Filter items based on search and available batches
  const filteredItems = useMemo(() => {
    return availableItems
    .filter(item =>
            (allowedTypes.length === 0 ||
             allowedTypesLower.includes((item.type || '').toLowerCase()) )
    )
    .filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
      const hasAvailableBatches = item.batches?.some(batch =>
        batch.available > 0 &&
        !usedItems.some(used =>
          used.inventoryId === item.itemId &&
          used.batchId === batch.batchId
        )
      );
      return matchesSearch && hasAvailableBatches;
    });
  }, [availableItems, allowedTypes, searchTerm, usedItems]);

  useEffect(() => {
    if (!isOpen) return;

    const loadAvailableStock = async () => {
      setLoading(true);
      try {
        const data = await fetchGroupedAvailableStock();
        setAvailableItems(data);
      } catch (error) {
        console.error("Failed to load inventory:", error);
      } finally {
        setLoading(false);
      }
    };

    loadAvailableStock();
  }, [isOpen]);

  const handleSelectItem = (item: InventoryItem) => {
    setSelectedItem(item);
    // Auto-select first available batch
    const firstAvailableBatch = item.batches?.find(batch =>
      batch.available > 0 &&
      !usedItems.some(used =>
        used.inventoryId === item.itemId &&
        used.batchId === batch.batchId
      )
    );
    setSelectedBatchId(firstAvailableBatch?.batchId || null);
    setQuantity(1);
  };

  const handleAddItem = () => {
    if (!selectedItem || !selectedBatchId) return;

    const selectedBatch = selectedItem.batches?.find(
      batch => batch.batchId === selectedBatchId
    );

    if (selectedBatch) {
      onSelectItem(selectedItem, quantity, selectedBatch);
      setSelectedItem(null);
      setSelectedBatchId(null);
      setQuantity(1);
      setSearchTerm("");
    }
  };

  // Render loading state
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

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Select Inventory Item</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4" />
            <Input
              placeholder="Search items..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Items List */}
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

          {/* Batch Selection */}
          {selectedItem && (
            <div className="space-y-3">
              <Select
                value={selectedBatchId || ""}
                onValueChange={setSelectedBatchId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select batch" />
                </SelectTrigger>
                <SelectContent>
                  {selectedItem.batches
                    ?.filter(batch =>
                      batch.available > 0 &&
                      !usedItems.some(used =>
                        used.inventoryId === selectedItem.itemId &&
                        used.batchId === batch.batchId
                      )
                    )
                    .map(batch => (
                      <SelectItem
                        key={batch.batchId}
                        value={batch.batchId}
                      >
                        {batch.batchNo} (Available: {batch.available} {batch.unit})
                        {batch.expiry && ` | Expires: ${new Date(batch.expiry).toLocaleDateString()}`}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>

              {/* Quantity Input */}
              {selectedBatchId && (
                <div>
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    min={1}
                    max={
                      selectedItem.batches?.find(b => b.batchId === selectedBatchId)?.available || 1
                    }
                    value={quantity}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value));
                      const max = selectedItem.batches?.find(b => b.batchId === selectedBatchId)?.available || 1;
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
                !selectedBatchId ||
                quantity < 1 ||
                (selectedItem.batches?.find(b => b.batchId === selectedBatchId)?.available || 0) < quantity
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

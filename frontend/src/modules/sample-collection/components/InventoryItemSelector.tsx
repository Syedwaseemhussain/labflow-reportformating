import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Search, TestTube, Beaker, Shield, Zap } from "lucide-react";

// Sample inventory items (in real app, this would come from props or API)
const inventoryItems = [
  {
    id: "INV-001",
    name: "Blood Collection Tubes",
    type: "Sample Item",
    category: "Blood Collection",
    quantity: 500,
    unit: "pieces",
    lowStockThreshold: 100,
    expiryDate: "2026-12-31"
  },
  {
    id: "INV-002",
    name: "Glucose Test Strips",
    type: "Reagent/Kit",
    category: "Diagnostic Reagents",
    quantity: 250,
    unit: "strips",
    lowStockThreshold: 50,
    expiryDate: "2025-06-30"
  },
  {
    id: "INV-003",
    name: "Latex Gloves",
    type: "PPE/Consumable",
    category: "Personal Protective Equipment",
    quantity: 1000,
    unit: "pairs",
    lowStockThreshold: 200,
    expiryDate: "2026-03-15"
  },
  {
    id: "INV-005",
    name: "Urine Containers",
    type: "Sample Item",
    category: "Sample Collection",
    quantity: 300,
    unit: "pieces",
    lowStockThreshold: 75,
    expiryDate: "2027-01-30"
  }
];

interface InventoryItemSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectItem: (item: any, quantity: number) => void;
}

export function InventoryItemSelector({ isOpen, onClose, onSelectItem }: InventoryItemSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "Sample Item":
        return <TestTube className="h-4 w-4" />;
      case "Reagent/Kit":
        return <Beaker className="h-4 w-4" />;
      case "PPE/Consumable":
        return <Shield className="h-4 w-4" />;
      case "Radiology Supply":
        return <Zap className="h-4 w-4" />;
      default:
        return <TestTube className="h-4 w-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "Sample Item":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Reagent/Kit":
        return "bg-green-100 text-green-800 border-green-200";
      case "PPE/Consumable":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "Radiology Supply":
        return "bg-purple-100 text-purple-800 border-purple-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const filteredItems = inventoryItems.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelectItem = () => {
    if (selectedItem && quantity > 0) {
      onSelectItem(selectedItem, quantity);
      setSelectedItem(null);
      setQuantity(1);
      setSearchTerm("");
    }
  };

  const handleClose = () => {
    setSelectedItem(null);
    setQuantity(1);
    setSearchTerm("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Select Inventory Item</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search items by name, ID, or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Items List */}
          <div className="grid gap-3 max-h-96 overflow-y-auto">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  selectedItem?.id === item.id
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:bg-muted/50'
                }`}
                onClick={() => setSelectedItem(item)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="font-mono">
                      {item.id}
                    </Badge>
                    <div>
                      <div className="font-medium">{item.name}</div>
                      <div className="text-sm text-muted-foreground">{item.category}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${getTypeColor(item.type)}`}>
                      {getTypeIcon(item.type)}
                      {item.type}
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{item.quantity} {item.unit}</div>
                      <div className="text-xs text-muted-foreground">Available</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Quantity Selection */}
          {selectedItem && (
            <div className="border-t pt-4 space-y-4">
              <div className="bg-muted/50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Selected Item:</h4>
                <div className="flex items-center justify-between">
                  <span>{selectedItem.name}</span>
                  <Badge variant="outline">{selectedItem.id}</Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity to Use</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    max={selectedItem.quantity}
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Unit</Label>
                  <div className="h-10 flex items-center px-3 bg-muted rounded-md">
                    {selectedItem.unit}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 border-t pt-4">
            <Button variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSelectItem}
              disabled={!selectedItem || quantity <= 0}
            >
              Add Item
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
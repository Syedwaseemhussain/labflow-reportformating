import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InventoryTable } from "@/components/inventory/InventoryTable";
import { AddInventoryItemDialog } from "@/components/inventory/AddInventoryItemDialog";
import { Package, Plus } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";

// Sample inventory data
const initialInventoryItems = [
  {
    id: "INV-001",
    name: "Blood Test Tubes",
    category: "Laboratory Supplies",
    quantity: 500,
    unit: "pieces",
    lowStockThreshold: 100,
    expiryDate: "2026-12-31",
  },
  {
    id: "INV-002",
    name: "Glucose Test Strips",
    category: "Diagnostic Reagents",
    quantity: 250,
    unit: "strips",
    lowStockThreshold: 50,
    expiryDate: "2025-06-30",
  },
  {
    id: "INV-003",
    name: "Latex Gloves",
    category: "Personal Protective Equipment",
    quantity: 1000,
    unit: "pairs",
    lowStockThreshold: 200,
    expiryDate: "2026-03-15",
  },
];

export default function Inventory() {
  const [inventoryItems, setInventoryItems] = useState(initialInventoryItems);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const addInventoryItem = (newItem) => {
    setInventoryItems([
      ...inventoryItems,
      {
        ...newItem,
        id: `INV-${(inventoryItems.length + 1).toString().padStart(3, "0")}`,
      },
    ]);
    setIsAddDialogOpen(false);
  };

  return (
    <DashboardLayout>
      <div className="animate-fade-in">
        <div className="flex justify-between items-center mb-6">
          <h1 className="font-bold text-3xl flex items-center gap-2">
            <Package className="h-8 w-8 text-primary" />
            Inventory Management
          </h1>
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Inventory Item
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Lab Inventory</CardTitle>
          </CardHeader>
          <CardContent>
            <InventoryTable items={inventoryItems} onUpdateItems={setInventoryItems} />
          </CardContent>
        </Card>

        <AddInventoryItemDialog
          isOpen={isAddDialogOpen}
          onClose={() => setIsAddDialogOpen(false)}
          onAddItem={addInventoryItem}
        />
      </div>
    </DashboardLayout>
  );
}

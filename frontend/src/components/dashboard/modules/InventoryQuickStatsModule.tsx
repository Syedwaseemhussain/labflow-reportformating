import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, Package, AlertTriangle } from "lucide-react";

export const InventoryQuickStatsModule = ({ inventoryData }) => {
  const stats = inventoryData || { expiringIn30Days: 0, zeroStock: 0, lowStock: 0 };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Inventory Quick Stats</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4 text-yellow-600" /> Expiring in 30 days
          </span>
          <span className="font-medium text-yellow-600">{stats.expiringIn30Days}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <AlertTriangle className="h-4 w-4 text-red-600" /> Zero stock
          </span>
          <span className="font-medium text-red-600">{stats.zeroStock}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <Package className="h-4 w-4 text-blue-600" /> Low stock
          </span>
          <span className="font-medium text-blue-600">{stats.lowStock}</span>
        </div>
      </CardContent>
    </Card>
  );
};

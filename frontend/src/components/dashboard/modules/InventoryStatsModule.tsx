// modules/InventoryStatsModule.tsx
import { StatCard } from "@/components/dashboard/StatCard";
import { Package, AlertTriangle, Clock, DollarSign } from "lucide-react";

export const InventoryStatsModule = ({ inventoryData }) => {
  const stats = inventoryData || {
    totalItems: 0,
    lowStock: 0,
    expired: 0,
    totalValue: 0,
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatCard
        title="Total Inventory Items"
        value={stats.totalItems}
        description="Across all categories"
        icon={Package}
      />
      <StatCard
        title="Low Stock Alerts"
        value={stats.lowStock}
        description="Items need restocking"
        icon={AlertTriangle}
        iconColor="text-yellow-600"
      />
      <StatCard
        title="Expired Items"
        value={stats.expired}
        description="Require immediate attention"
        icon={Clock}
        iconColor="text-red-600"
      />
      <StatCard
        title="Inventory Value"
        value={`PKR ${stats.totalValue.toLocaleString()}`}
        description="Total stock worth"
        icon={DollarSign}
        iconColor="text-green-600"
      />
    </div>
  );
};

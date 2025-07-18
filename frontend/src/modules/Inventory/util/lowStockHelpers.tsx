import React from "react";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle } from "lucide-react";


export function getLowStockStatus(quantity: number, threshold: number) {
  if (quantity == null || threshold == null) return null;

  if (quantity <= 0) {
    return (
      <Badge className="bg-red-100 text-red-700 px-3">
        <span className="font-bold">Out of Stock</span>
      </Badge>
    );
  }
  if (quantity <= threshold) {
    return (
      <Badge
        className="inline-flex items-center gap-1 bg-orange-50 text-orange-700 rounded-full px-2 py-0.5 w-fit border-0 shadow-none"
        style={{ minWidth: "unset", width: "fit-content" }} // Only if needed!
      >
        <AlertTriangle className="w-4 h-4 text-orange-500 mr-1" />
        <span className="font-medium">Low Stock</span>
      </Badge>

    );
  }
  return null;
}

import { Badge } from "@/components/ui/badge";
import type { ReactNode } from "react";

interface VolumeDisplayProps {
  quantity: string | number;
  size: string | number;
  unit?: string; // measuring unit (e.g. ml, g)
  purchasedAs?: string; // purchased unit (e.g. Bottle, Box, Piece)
  itemType?: "reagent" | "kit" | "sample-collection";
}

export const getVolumeDisplay = ({
  quantity,
  size,
  unit,
  purchasedAs,
  itemType = "reagent"
}: VolumeDisplayProps): ReactNode => {
  // Parse numeric values safely
  const qty = Math.max(0, parseFloat(String(quantity)) || 0);
  const sizeValue = Math.max(0, parseFloat(String(size)) || 0);

  // Extract unit from size string if not provided
  const sizeStr = String(size);
  const sizeUnit = unit || sizeStr.replace(/[\d.-]/g, "").trim() || "unit";

  // Calculate total volume for reagents
  const totalVolume = qty * sizeValue;

  // Normalize purchasedAs for plural form
  const purchasedLabel = purchasedAs
    ? qty === 1
      ? purchasedAs
      : purchasedAs.endsWith("s")
      ? purchasedAs
      : purchasedAs + "s"
    : qty === 1
    ? "bottle"
    : "bottles";

  switch (itemType) {
    case "reagent":
      return (
        <div className="inline-flex flex-col">
          <span className="font-medium">
            {totalVolume} {sizeUnit}
          </span>
          <span className="text-xs text-muted-foreground">
            {qty} {purchasedLabel}
          </span>
        </div>
      );

    case "kit":
      return (
        <Badge variant="outline">
          {qty} × {sizeValue} {sizeUnit}
          <Badge variant="secondary" className="ml-1">
            Kit
          </Badge>
        </Badge>
      );

    default: // sample-collection and others
      return (
        <Badge variant="outline">
          {qty} {purchasedAs || sizeUnit}
        </Badge>
      );
  }
};

import { Badge } from "@/components/ui/badge";
import type { ReactNode } from "react";

interface VolumeDisplayProps {
  quantity: string | number;
  size: string | number;
  unit?: string;
  itemType?: 'reagent' | 'kit' | 'sample-collection';
}

export const getVolumeDisplay = ({
  quantity,
  size,
  unit,
  itemType = 'reagent'
}: VolumeDisplayProps): ReactNode => {
  // Parse numeric values safely
  const qty = Math.max(0, parseFloat(String(quantity)) || 0);
  const sizeValue = Math.max(0, parseFloat(String(size))) || 0;

  // Extract unit from size string if not provided
  const sizeStr = String(size);
  const sizeUnit = unit || sizeStr.replace(/[\d.-]/g, '').trim() || 'unit';

  // Calculate total volume for reagents
  const totalVolume = qty * sizeValue;

  switch (itemType) {
    case 'reagent':
      return (
        <div className="inline-flex flex-col">
          <span className="font-medium">{totalVolume} {sizeUnit}</span>
          <span className="text-xs text-muted-foreground">
            {qty} {qty === 1 ? 'bottle' : 'bottles'}
          </span>
        </div>
      );

    case 'kit':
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
          {qty} {sizeUnit}
        </Badge>
      );
  }
};
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronRight, Edit, Trash2, Truck, MoreVertical } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { getExpiryStatus } from '@inventory/util/expiryHelpers';
export interface LabActiveBatch {
  id: string;
  itemId: string;
  batchNumber: string;
  quantity: number;
  unit: string;
  size?: string;
  expiryDate?: string | Date;
  receivedDate?: string | Date;
  issuedTo?: string;
  issuedBy?: string;
}

export interface LabActiveGroupedItem {
  itemId: string;
  itemName: string;
  color?: string;
  type: string;
  totalQuantity: number;
  sizeBuckets?: Record<string, number>;
}

interface Props {
  summaries: LabActiveGroupedItem[];
  batchesMap: Record<string, LabActiveBatch[]>;
  expandedGroups: Set<string>;
  onToggleGroup: (itemId: string) => void;
  loadMore: (itemId: string) => Promise<void>;
  onEditBatch?: (batch: LabActiveBatch) => void;
  onDeleteBatch?: (batch: LabActiveBatch) => void;
  onRevertIssue?: (batch: LabActiveBatch) => void;
  pageSize?: number;
}

export const LabActiveStockTable: React.FC<Props> = ({
  summaries = [],
  batchesMap,
  expandedGroups,
  onToggleGroup,
  loadMore,
  onEditBatch,
  onDeleteBatch,
  onRevertIssue,
  pageSize = 50,
}) => {
  if (summaries.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-16 text-center">
        <Truck className="mx-auto mb-4 h-16 w-16 text-muted-foreground" />
        <h3 className="text-lg font-semibold">No issued/active stock found</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Issued/active stock will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {summaries.map(group => {
        const isOpen = expandedGroups.has(group.itemId);
        const batches = batchesMap[group.itemId] || [];
        const hasMore = batches.length >= pageSize;

        return (
          <div key={group.itemId} className="border rounded-lg overflow-hidden">
            {/* Group header */}
            <div
              className="flex items-center justify-between bg-muted/50 px-4 py-3 cursor-pointer hover:bg-muted/70"
              onClick={() => onToggleGroup(group.itemId)}
            >
              <div className="flex items-center gap-3 min-w-0">
                {isOpen
                  ? <ChevronDown className="h-5 w-5 flex-shrink-0" />
                  : <ChevronRight className="h-5 w-5 flex-shrink-0" />
                }
                {group.color && (
                  <span
                    className="inline-block h-3 w-3 rounded-full border flex-shrink-0"
                    style={{ backgroundColor: group.color }}
                  />
                )}
                <span className="font-medium text-foreground truncate">{group.itemName || group.name || "Unknown"}</span>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-semibold">{group.totalQuantity?.toLocaleString?.() || "0"}</span>
                {/* Size badges */}
                <div className="flex flex-wrap gap-1">
                  {group.sizeBuckets && Object.entries(group.sizeBuckets).map(([sz, qty]) => (
                    <Badge key={sz} variant="outline" className="text-xs whitespace-nowrap">
                      {sz} <span className="font-normal">({qty})</span>
                    </Badge>
                  ))}
                </div>
                <Badge
                  className={cn(
                    'text-xs font-medium whitespace-nowrap',
                    group.type === 'Sample Item' && 'bg-emerald-100 text-emerald-700',
                    group.type === 'Reagent/Kit' && 'bg-cyan-100 text-cyan-700',
                    group.type === 'PPE/Consumable' && 'bg-orange-100 text-orange-700',
                    group.type === 'Radiology Supply' && 'bg-purple-100 text-purple-700'
                  )}
                >
                  {group.type}
                </Badge>
              </div>

            </div>

            {/* Expanded sub-table */}
            {isOpen && (
              <div className="overflow-x-auto">
                <table className="min-w-[650px] w-full table-fixed text-sm">
                  <thead className="bg-muted/30">
                    <tr>
                      <th className="px-4 py-2 text-left whitespace-nowrap">Batch #</th>
                      <th className="px-4 py-2 text-left whitespace-nowrap">Available</th>
                      <th className="px-4 py-2 text-left whitespace-nowrap">Size</th>
                      <th className="px-4 py-2 text-left whitespace-nowrap">Issued To</th>
                      <th className="px-4 py-2 text-left whitespace-nowrap">Issued By</th>
                      <th className="px-4 py-2 text-left whitespace-nowrap">Received</th>
                      <th className="px-4 py-2 text-left whitespace-nowrap">Expiry</th>
                      <th className="px-4 py-2 text-center whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {batches.map(batch => {
                      const isOutOfStock = batch.quantity === 0;
                      return (
                        <tr key={batch.id}>

                          <td className="px-4 py-2 font-mono">{batch.batchNumber}</td>
                          {/* Available */}
                          <td className="px-4 py-2">
                            <div className="flex flex-col gap-1">
                              <span className={`font-semibold ${isOutOfStock ? "text-red-600" : ""}`}>
                                {batch.quantity} {batch.unit}
                              </span>
                              {isOutOfStock && (
                                <span className="inline-block text-xs font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded">
                                  Out of Stock
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-2">
                            {batch.size
                              ? <Badge variant="outline" className="text-xs">{batch.size}</Badge>
                              : '—'
                            }
                          </td>
                          <td className="px-4 py-2">{batch.issuedTo || '—'}</td>
                          <td className="px-4 py-2">{batch.issuedBy || '—'}</td>
                          <td className="px-4 py-2">{batch.receivedDate ? format(new Date(batch.receivedDate), 'MMM dd, yyyy') : '—'}</td>
                          <td className="px-4 py-2">
                            {!isOutOfStock ? (
                              <span>{getExpiryStatus(batch.expiryDate)}</span>
                            ) : (
                              <span className="text-xs text-muted-foreground italic">(Batch exhausted)</span>
                            )}
                          </td>

                          <td className="px-2 py-2 text-center">
                            {/* <Button size="sm" variant="ghost"><Edit /></Button>
                            <Button size="sm" variant="ghost"><Trash2 /></Button>
                            <Button size="sm" variant="ghost"><Truck /></Button> */}
                            {/* Add actions if needed */}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {hasMore && (
                  <div className="p-4 flex justify-center">
                    <Button onClick={() => loadMore(group.itemId)}>
                      Load more
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

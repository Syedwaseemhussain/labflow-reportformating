import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Edit, Trash2, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useLabFormat } from "@/hooks/useLabFormat";
import { IfHasPermission } from "@/components/secure/IfHasPermission";


export interface InventoryItem {
  _id: string;
  itemId?: string;
  name: string;
  type: string;
  category: string;
  quantity: number;
  unit: string;
  lowStockThreshold: number;
  expiryDate: string;
}

interface Props {
  items: InventoryItem[];
  onEdit: (item: InventoryItem) => void;
  onView: (item: InventoryItem) => void;
  onDelete: (item: InventoryItem) => void;
}

export function InventoryTable({ items, onEdit, onView, onDelete }: Props) {
  const getStockStatusColor = (qty: number, thresh: number) =>
    qty <= thresh ? "destructive" : "green";
  const { formatDate, formatCurrency } = useLabFormat();

  return (
    <IfHasPermission permission="check_lab_items">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Color</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Category</TableHead>
            {/*<TableHead>Quantity</TableHead>
          <TableHead>In Stock</TableHead>
          <TableHead>Expiry</TableHead> */}
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item._id}>
              <TableCell>
                {item.itemId ? item.itemId : item._id ? item._id.slice(-6).toUpperCase() : "N/A"}
              </TableCell>
              <TableCell>{item.name}</TableCell>
              <TableCell>{item.color ? (
                <span className="inline-block w-6 h-6 rounded-full border" style={{ background: item.color }} title={item.color} />
              ) : (
                "-"
              )}
              </TableCell>
              <TableCell>{item.type}</TableCell>
              <TableCell>{item.category}</TableCell>
              {/*<TableCell>
              {item.quantity} {item.unit}
            </TableCell>
            <TableCell>
              <span>
                {item.quantity}
                {item.quantity <= item.lowStockThreshold && (
                  <span className="ml-2 px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-semibold">
                    Low Stock
                  </span>
                )}
              </span>

            </TableCell>
            <TableCell>{formatDate(item.expiryDate)}</TableCell>*/}
              <TableCell>
                <div className="flex gap-1">
                  <TooltipProvider>
                    <Tooltip>
                      {/*<TooltipTrigger asChild>
                      <Button size="icon" variant="ghost" onClick={() => onView(item)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>*/}
                      <TooltipContent>View</TooltipContent>
                    </Tooltip>
                    <IfHasPermission permission="edit_item">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button size="icon" variant="ghost" onClick={() => onEdit(item)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Edit</TooltipContent>
                      </Tooltip>
                    </IfHasPermission>

                    <IfHasPermission permission="delete_item">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button size="icon" variant="ghost" onClick={() => onDelete(item)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Delete</TooltipContent>
                      </Tooltip>
                    </IfHasPermission>
                  </TooltipProvider>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </IfHasPermission >
  );
}

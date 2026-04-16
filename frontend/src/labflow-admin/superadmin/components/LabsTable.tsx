import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, Eye, Edit, Trash, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";

interface LabsTableProps {
  labs: any[];
  sortBy: string;
  sortOrder: "asc" | "desc";
  onSort: (field: string) => void;
  onViewDetails: (lab: any) => void;
  onManageLab: (lab: any) => void;
  onDeleteLab: (labId: string) => void;
  formatCurrency: (amount: number) => string;
}

const STATUS_COLORS: Record<string, string> = {
  Active: "bg-green-100 text-green-800",
  Suspended: "bg-red-100 text-red-800",
  Inactive: "bg-gray-100 text-gray-800",
  SubscriptionExpired: "bg-orange-100 text-orange-800",
};

const PLAN_COLORS: Record<string, string> = {
  Premium: "bg-[#FFD700] text-black",
  Enterprise: "bg-purple-500 text-white",
  Standard: "bg-[#008080] text-white",
  Basic: "bg-gray-500 text-white",
  Trial: "bg-blue-500 text-white",
};

interface SortableHeaderProps {
  label: string;
  field: string;
  currentSort: string;
  currentOrder: "asc" | "desc";
  onSort: (field: string) => void;
}

function SortableHeader({ label, field, currentSort, currentOrder, onSort }: SortableHeaderProps) {
  const isActive = currentSort === field;
  return (
    <TableHead
      className="cursor-pointer select-none hover:bg-muted/50 whitespace-nowrap"
      onClick={() => onSort(field)}
    >
      <div className="flex items-center gap-1">
        {label}
        {isActive ? (
          currentOrder === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
        ) : (
          <ArrowUpDown className="h-3 w-3 text-muted-foreground/50" />
        )}
      </div>
    </TableHead>
  );
}

function formatRelativeTime(dateStr: string | null): string {
  if (!dateStr) return "-";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

export function LabsTable({
  labs,
  sortBy,
  sortOrder,
  onSort,
  onViewDetails,
  onManageLab,
  onDeleteLab,
  formatCurrency,
}: LabsTableProps) {
  return (
    <div className="border rounded-md overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <SortableHeader label="Lab Name" field="name" currentSort={sortBy} currentOrder={sortOrder} onSort={onSort} />
            <TableHead className="whitespace-nowrap">Owner</TableHead>
            <SortableHeader label="Status" field="labStatus" currentSort={sortBy} currentOrder={sortOrder} onSort={onSort} />
            <TableHead className="whitespace-nowrap">Plan</TableHead>
            <SortableHeader label="Patients" field="patientsCount" currentSort={sortBy} currentOrder={sortOrder} onSort={onSort} />
            <SortableHeader label="Tests" field="testsThisMonth" currentSort={sortBy} currentOrder={sortOrder} onSort={onSort} />
            <SortableHeader label="Reports" field="reportsThisMonth" currentSort={sortBy} currentOrder={sortOrder} onSort={onSort} />
            <SortableHeader label="Active Users" field="activeUsersLast24h" currentSort={sortBy} currentOrder={sortOrder} onSort={onSort} />
            <SortableHeader label="Last Login" field="lastLoginAt" currentSort={sortBy} currentOrder={sortOrder} onSort={onSort} />
            <SortableHeader label="Storage" field="storageMB" currentSort={sortBy} currentOrder={sortOrder} onSort={onSort} />
            <SortableHeader label="Revenue" field="monthlyRevenue" currentSort={sortBy} currentOrder={sortOrder} onSort={onSort} />
            <TableHead className="w-[50px]"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {labs.length === 0 ? (
            <TableRow>
              <TableCell colSpan={12} className="text-center py-8 text-muted-foreground">
                No labs found.
              </TableCell>
            </TableRow>
          ) : (
            labs.map((lab) => (
              <TableRow key={lab.id} className="hover:bg-muted/30">
                <TableCell className="font-medium whitespace-nowrap">
                  <div>
                    <span>{lab.name}</span>
                    <p className="text-xs text-muted-foreground">{lab.shortCode}</p>
                  </div>
                </TableCell>
                <TableCell className="text-sm whitespace-nowrap">
                  <div>
                    <span>{lab.owner || "-"}</span>
                    <p className="text-xs text-muted-foreground">{lab.ownerPhone || ""}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge className={STATUS_COLORS[lab.labStatus] || STATUS_COLORS[lab.status] || "bg-blue-100 text-blue-800"}>
                    {lab.labStatus === "SubscriptionExpired" ? "Expired" : (lab.labStatus || lab.status || "-")}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge className={PLAN_COLORS[lab.actualPlan || lab.plan] || "bg-slate-500 text-white"}>
                    {lab.actualPlan || lab.plan || "-"}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-right">{lab.patientsCount?.toLocaleString()}</TableCell>
                <TableCell className="text-sm text-right">{lab.testsThisMonth}</TableCell>
                <TableCell className="text-sm text-right">{lab.reportsThisMonth || 0}</TableCell>
                <TableCell className="text-sm text-right">{lab.activeUsersLast24h || 0}</TableCell>
                <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                  {formatRelativeTime(lab.lastLoginAt)}
                </TableCell>
                <TableCell className="text-sm text-right whitespace-nowrap">
                  {lab.storageMB ? `${lab.storageMB} MB` : "-"}
                </TableCell>
                <TableCell className="text-sm text-right whitespace-nowrap">
                  {formatCurrency(lab.monthlyRevenue || 0)}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onViewDetails(lab)}>
                        <Eye className="h-4 w-4 mr-2" /> View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onManageLab(lab)}>
                        <Edit className="h-4 w-4 mr-2" /> Manage Lab
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => onDeleteLab(lab._id || lab.id)}
                      >
                        <Trash className="h-4 w-4 mr-2" /> Delete Lab
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

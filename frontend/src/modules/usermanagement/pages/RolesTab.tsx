import React, { useState, useEffect, useCallback } from "react";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Check, Plus, Edit, Trash2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLabFormat } from "@/hooks/useLabFormat";
import { apiClient } from "@/lib/api";
import { RoleForm } from "@usermanagement/components/RoleForm";
import { getAllPermissions } from "@/constants/permissions";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { Role } from "@/types/permissions";


export default function RolesTab() {
  const { user } = useAuth(); // ✅ get labId
  const { toast } = useToast();
  const [roles, setRoles] = useState<Role[]>([]);
  const [map, setMap] = useState<Record<string, Set<string>>>({});
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [current, setCurrent] = useState<Role | null>(null);
  const { inventoryEnabled } = useLabFormat();
  const ALL_PERMISSIONS = getAllPermissions(inventoryEnabled);

  const fetchRoles = useCallback(async () => {
    try {
      const { data } = await apiClient.get<Role[]>("/roles");
      setRoles(data);

      const m: Record<string, Set<string>> = {};
      ALL_PERMISSIONS.forEach((p) => (m[p] = new Set()));
      data.forEach((r) =>
        r.permissions.forEach((perm) => m[perm]?.add(r._id))
      );
      setMap(m);
    } catch (err: any) {
      toast({ title: "Load failed", description: err.message, variant: "destructive" });
    }
  }, [toast]);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this role?")) return;
    try {
      await apiClient.delete(`/roles/${id}`);
      toast({ title: "Role deleted" });
      fetchRoles();
    } catch (err: any) {
      toast({ title: "Delete failed", description: err.message, variant: "destructive" });
    }
  };

  return (
    <IfHasPermission permission="view_roles">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Roles</h2>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2" />Add Role</Button>
            </DialogTrigger>

            <IfHasPermission permission="create_role">

              <DialogContent className="w-full max-w-4xl mx-auto p-0">
                <DialogHeader className="px-6 pt-4">
                  <DialogTitle>Add New Role</DialogTitle>
                  <DialogDescription>Select permissions for this role.</DialogDescription>
                </DialogHeader>
                <RoleForm
                  onSuccess={() => {
                    setAddOpen(false);
                    fetchRoles();
                  }}
                />
              </DialogContent>
            </IfHasPermission>
          </Dialog>
        </div>

        {/* Roles Table */}
        <div className="overflow-auto bg-card rounded-lg shadow-sm">
          <Table>
            <TableHeader className="bg-muted/50 sticky top-0 z-10">
              <TableRow>
                <TableHead>Role</TableHead>
                {ALL_PERMISSIONS
                  .filter((perm) => perm.startsWith("view_") && perm !== "view_dashboard")
                  .map((perm) => (
                    <TableHead key={perm} className="text-center capitalize">
                      {perm.replace(/_/g, " ")}
                    </TableHead>
                  ))}
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {roles.map((r, i) => (
                <TableRow
                  key={r._id}
                  className={`${i % 2 === 0 ? "bg-card" : "bg-muted"} hover:bg-muted/70 transition-colors`}
                >
                  <TableCell>{r.name}</TableCell>
                  {ALL_PERMISSIONS
                    .filter((perm) => perm.startsWith("view_") && perm !== "view_dashboard")
                    .map((perm) => (
                      <TableCell key={perm} className="text-center">
                        {map[perm]?.has(r._id) && <Check className="text-green-600 inline" />}
                      </TableCell>
                    ))}
                  <TableCell className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">•••</Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {r.name.toLowerCase() === "owner" ? (
                          <DropdownMenuItem disabled className="opacity-60">
                            <Edit className="mr-2 h-4 w-4" /> Protected Role
                          </DropdownMenuItem>
                        ) : (
                          <>
                            <IfHasPermission permission="update_role">
                              <DropdownMenuItem
                                onClick={() => {
                                  setCurrent(r);
                                  setEditOpen(true);
                                }}
                              >

                                <Edit className="mr-2 h-4 w-4" /> Edit
                              </DropdownMenuItem>
                            </IfHasPermission>

                            <IfHasPermission permission="delete_role">
                              <DropdownMenuItem onClick={() => handleDelete(r._id)}>
                                <Trash2 className="mr-2 h-4 w-4 text-red-600" /> Delete
                              </DropdownMenuItem>
                            </IfHasPermission>
                          </>
                        )}
                      </DropdownMenuContent>

                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>

          </Table>
        </div>

        {/* Edit Dialog */}
        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent className="w-full max-w-4xl mx-auto p-0">
            <DialogHeader className="px-6 pt-4">
              <DialogTitle>Edit Role</DialogTitle>
              <DialogDescription>Modify permissions for this role.</DialogDescription>
            </DialogHeader>
            {current && (
              <RoleForm
                defaultValues={current}
                onSuccess={() => {
                  setEditOpen(false);
                  fetchRoles();
                }}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </IfHasPermission >
  );
}

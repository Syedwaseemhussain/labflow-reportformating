// src/pages/UserManagement.tsx
import React, { useState, useEffect, useCallback } from "react";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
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
import { useToast } from "@/components/ui/use-toast";
import { Search, Filter, Plus, Edit, Trash2 } from "lucide-react";
import { apiClient } from "@/lib/api";
import LoadingScreen from "@/components/LoadingScreen";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { useLocation } from "react-router-dom";


import RolesTab from "./RolesTab";
import UserForm from "@usermanagement/components/UserForm";

type Role = { _id: string; name: string };
type User = {
  _id: string;
  name: string;
  email: string;
  mobile: string;
  role: Role;
  status: "active" | "inactive";
};

export default function UserManagement() {
  const [activeTab, setActiveTab] = useState<"users" | "roles">("users");
  const [loading, setLoading] = useState(true);
  const location = useLocation(); // ✅ Get current location

  useEffect(() => {
    const hash = location.hash.replace('#', '');
    if (hash === 'roles') {
      setActiveTab('roles');
    } else {
      setActiveTab('users');
    }
  }, [location.hash]);

  useEffect(() => {
    setLoading(true);
    // simulate fetch delay
    const timeout = setTimeout(() => setLoading(false), 800);
    return () => clearTimeout(timeout);
  }, []);

  if (loading) return <LoadingScreen />;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">User Management</h1>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="users">Staff Accounts</TabsTrigger>
          <IfHasPermission permission="view_roles">
            <TabsTrigger value="roles">Roles & Permissions</TabsTrigger>
          </IfHasPermission>
        </TabsList>
        <TabsContent value="users">
          <UsersTab />
        </TabsContent>
        <TabsContent value="roles">
          <RolesTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function UsersTab() {
  const { toast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [current, setCurrent] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchRoles = useCallback(async () => {
    try {
      const { data } = await apiClient.get<Role[]>("/roles");
      setRoles(data);
    } catch (err: any) {
      toast({
        title: "Failed to load roles",
        description: err.message,
        variant: "destructive",
      });
    }
  }, [toast]);

  const fetchUsers = useCallback(async () => {
    try {
      const { data } = await apiClient.get<{ users: User[] }>("/users/current-lab-users");
      setUsers(data.users);
    } catch (err: any) {
      toast({
        title: "Failed to load users",
        description: err.message,
        variant: "destructive",
      });
    }
  }, [toast]);

  useEffect(() => {
    fetchRoles();
    fetchUsers();
  }, [fetchRoles, fetchUsers]);

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase());
    const matchesRole =
      roleFilter === "all" || user.role?.name === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this user?")) return;
    try {
      await apiClient.delete(`/users/${id}`);
      toast({ title: "User deleted successfully" });
      fetchUsers();
    } catch (err: any) {
      toast({
        title: "Delete failed",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setCurrent(null);
  };

  const handleFormSubmitSuccess = () => {
    handleDialogClose();
    fetchUsers();
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <Input
          placeholder="Search users..."
          icon={<Search />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-1/3"
        />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <Filter className="mr-2" />
              {roleFilter === "all" ? "All Roles" : roleFilter}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => setRoleFilter("all")}>
              All Roles
            </DropdownMenuItem>
            {roles.map((role) => (
              <DropdownMenuItem
                key={role._id}
                onClick={() => setRoleFilter(role.name)}
              >
                {role.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <IfHasPermission permission="create_user">
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2" />
            Add User
          </Button>
        </IfHasPermission>
      </div>

      {/* Users Table */}
      <div className="bg-card rounded-lg shadow-sm overflow-auto">
        <Table>
          <TableHeader className="bg-muted/50 sticky top-0 z-10">
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Mobile</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.map((user) => (
              <TableRow key={user._id} className="hover:bg-muted/70">
                <TableCell>{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>{user.mobile}</TableCell>
                <TableCell>
                  <Badge>{user.role?.name || "No Role"}</Badge>
                </TableCell>
                <TableCell>
                  <Badge variant={user.status === "active" ? "success" : "secondary"}>
                    {user.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">•••</Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <IfHasPermission permission="update_user">
                        <DropdownMenuItem
                          onClick={() => {

                            setCurrent(user);
                            setDialogOpen(true);
                          }}
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                      </IfHasPermission>


                      <IfHasPermission permission="delete_user">
                        <DropdownMenuItem
                          disabled={user.role?.name?.toLowerCase() === "owner"}
                          onClick={() => {
                            if (user.role?.name?.toLowerCase() === "owner") return;
                            handleDelete(user._id);
                          }}
                          className={user.role?.name?.toLowerCase() === "owner" ? "opacity-60 cursor-not-allowed" : ""}
                        >
                          <Trash2 className="mr-2 h-4 w-4 text-red-600" />
                          {user.role?.name?.toLowerCase() === "owner" ? "Protected" : "Delete"}
                        </DropdownMenuItem>
                      </IfHasPermission>


                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* User Form Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {current ? "Edit User" : "Create New User"}
            </DialogTitle>
          </DialogHeader>
          <UserForm
            key={current?._id || "create"}
            roles={roles}
            defaultValues={
              current
                ? {
                  _id: current._id,
                  name: current.name,
                  email: current.email,
                  mobile: current.mobile,
                  role: current.role?._id,
                  status: current.status,
                }
                : undefined
            }
            onSuccess={handleFormSubmitSuccess}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
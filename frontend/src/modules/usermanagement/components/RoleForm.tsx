import { useState } from "react";
import { useForm } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/contexts/AuthContext";
import { useLabFormat } from "@/hooks/useLabFormat";

const INVENTORY_ACTION_GROUPS = {
  "Lab Items": [
    { key: "check_lab_items", label: "View Lab Item" },
    { key: "add_item", label: "Add Item" },
    { key: "edit_item", label: "Edit Item" },
    { key: "delete_item", label: "Delete Item" },
  ],
  "Lab Store/Stock": [
    { key: "check_stock", label: "View Lab Stock" },
    { key: "add_stock", label: "Add Stock" },
    { key: "edit_stock", label: "Edit Stock" },
    { key: "delete_stock", label: "Delete Stock" },
    { key: "issue_stock", label: "Issue Stock" },
    { key: "reorder_stock", label: "Reorder Stock" },
  ],
  "Lab Active Stock": [
    { key: "check_active_stock", label: "View Active Stock" },
    { key: "approve_stock_issue", label: "Approve Issued Stock" },
    { key: "reject_stock_issue", label: "Reject Issued Stock" },
    { key: "issue_fromstock", label: "Issue from Stock" },
  ],
  "Issued Item Log": [
    { key: "check_log", label: "View Lab Issue Log" },
    { key: "edit_issue", label: "Edit Issued Stock" },
    { key: "view_stockconsumption", label: "View Stock Consumption" },
  ],
  "Lab Flow Inventory": [
    { key: "labflow_inventory", label: "View Labflow Inventory" },
  ],
};

const INVENTORY_ACTIONS = Object.values(INVENTORY_ACTION_GROUPS).flat().map(({ key }) => key);

const ACTION_GROUPS: Record<string, string[]> = {
  view_patients: ["add_patient", "edit_patient", "profile_patient"],
  view_tests_catalog: ["add_test", "edit_test", "delete_test", "toggle_test_status","export_tests",  "custom_health_pack"],
  view_templates: ["templates","create_templates", "edit_templates"],
  view_tests_results: ["process_test", "complete_test", "write_report"],
  view_sample_collections: ["collect_samples"],
  view_reports: ['print_report', "share_report", "download_report"],
  view_finance: ["view_income", "view_expenses", "view_commissions", "view_unpaid"],
  view_inventory: INVENTORY_ACTIONS,
  view_doctor_referrals: ["add_referral", "edit_referral", "view_profile"],
  view_settings: ["edit_lab_details", "manage_system_preferences", "payments_methods", "view_lab_staff_doctors", "view_letter_head"],
  view_users_management: [
    "view_users", "create_user", "update_user", "delete_user", "assign_roles"
  ],
  view_roles: ["create_role", "update_role", "delete_role"],
  view_lab_analytics: ["view_lab_analytics", "view_lab_referenceIds", "export_lab_referenceIds"],
};

const formatPermissionName = (perm: string): string => {
  return perm.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
};

const getViewPermissions = (inventoryEnabled: boolean) => {
  const basePermissions = [
    "view_dashboard",
    "view_tests_catalog",
    "view_templates",
    "view_patients",
    "view_sample_collections",
    "view_tests_results",
    "view_reports",
    "view_finance",
    "view_settings",
    "view_users_management",
    "view_doctor_referrals",
    "view_roles",
    "view_lab_analytics",
  ];

  return [
    ...basePermissions,
    ...(inventoryEnabled ? ["view_inventory"] : [])
  ];
};

export function RoleForm({ defaultValues = null, onSuccess }: {
  defaultValues?: { _id?: string; name?: string; permissions?: string[] } | null;
  onSuccess?: () => void;
}) {
  const { user } = useAuth();
  const { inventoryEnabled } = useLabFormat();
  const { toast } = useToast();
  const [permissions, setPermissions] = useState<string[]>(defaultValues?.permissions || []);

  const VIEW_PERMISSIONS = getViewPermissions(inventoryEnabled);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<{ name: string }>({
    defaultValues: { name: defaultValues?.name || "" },
  });

  const togglePermission = (perm: string) => {
    setPermissions((prev) => {
      const isParent = VIEW_PERMISSIONS.includes(perm);
      const isChecked = prev.includes(perm);

      if (isParent) {
        if (isChecked) {
          const childPerms = ACTION_GROUPS[perm] || [];
          return prev.filter(p => p !== perm && !childPerms.includes(p));
        } else {
          return [...prev, perm];
        }
      }

      if (isChecked) {
        return prev.filter(p => p !== perm);
      } else {
        const parent = Object.keys(ACTION_GROUPS).find((key) =>
          ACTION_GROUPS[key].includes(perm)
        );
        const newPerms = [...prev, perm];
        if (parent && !prev.includes(parent)) {
          newPerms.push(parent);
        }
        return newPerms;
      }
    });
  };

  const onSubmitHandler = async (values: { name: string }) => {
    const payload = {
      name: values.name.trim(),
      permissions,
    };

    if (!payload.name) {
      toast({ title: "Role name is required", variant: "destructive" });
      return;
    }
    if (payload.permissions.length === 0) {
      toast({ title: "At least one permission is required", variant: "destructive" });
      return;
    }

    try {
      if (defaultValues && defaultValues._id) {
        await apiClient.patch(`/roles/${defaultValues._id}`, payload, {
          headers: { Authorization: `Bearer ${localStorage.getItem("labflow_token")}` },
        });
        toast({ title: "Role Updated", description: `Role "${payload.name}" has been updated successfully.` });
      } else {
        await apiClient.post("/roles", payload, {
          headers: { Authorization: `Bearer ${localStorage.getItem("labflow_token")}` },
        });
        toast({ title: "Role Created", description: `Role "${payload.name}" has been created successfully.` });
      }
      onSuccess?.();
    } catch (err: any) {
      toast({
        title: "Operation Failed",
        description: err?.response?.data?.message || "An unexpected error occurred.",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto shadow-lg h-[85vh] flex flex-col">
      <CardContent className="pt-6 overflow-y-auto flex-1">
        <form onSubmit={handleSubmit(onSubmitHandler)} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="roleName" className="font-semibold">Role Name</Label>
            <Input
              id="roleName"
              {...register("name", { required: "Role name is required" })}
              placeholder="e.g., Lab Technician"
              className={errors.name ? "border-destructive" : ""}
            />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-3">
            <Label className="text-md font-semibold text-foreground">Permissions</Label>
            <ScrollArea className="w-full rounded-md border overflow-y-auto max-h-[calc(85vh-250px)]">
              <div className="p-2 sm:p-4 space-y-5">
                {VIEW_PERMISSIONS.map((permGroup, index) => (
                  <div key={permGroup}>
                    <Card className="shadow-sm">
                      <CardHeader className="pb-3 pt-4 px-4 bg-muted/30 rounded-t-md">
                        <div className="flex items-center space-x-3">
                          <Checkbox
                            id={permGroup}
                            checked={permissions.includes(permGroup)}
                            onCheckedChange={() => togglePermission(permGroup)}
                            className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                          />
                          <Label htmlFor={permGroup} className="text-base font-medium text-primary cursor-pointer">
                            {formatPermissionName(permGroup)}
                          </Label>
                        </div>
                      </CardHeader>

                      {permGroup === "view_inventory" && inventoryEnabled ? (
                        permissions.includes("view_inventory") && (
                          <CardContent className="pt-3 pb-4 px-4">
                            <p className="text-xs font-medium text-muted-foreground mb-2 ml-1">Inventory actions:</p>
                            {Object.entries(INVENTORY_ACTION_GROUPS).map(([group, perms]) => (
                              <div key={group} className="mb-6 pb-2">
                                <div className="font-semibold text-[14px] mb-2">{group}</div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-8 gap-y-3 px-4 sm:px-8">
                                  {perms.map(({ key, label }) => (
                                    <div key={key} className="flex items-center space-x-3 py-2 px-2 hover:bg-accent/40 rounded transition-all">
                                      <Checkbox
                                        id={key}
                                        className="scale-110"
                                        checked={permissions.includes(key)}
                                        onCheckedChange={() => togglePermission(key)}
                                        disabled={!permissions.includes("view_inventory")}
                                      />
                                      <Label htmlFor={key} className="text-sm">{label}</Label>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </CardContent>
                        )
                      ) : (
                        permissions.includes(permGroup) && ACTION_GROUPS[permGroup] && (
                          <CardContent className="pt-3 pb-4 px-4">
                            <p className="text-xs font-medium text-muted-foreground mb-2 ml-1">Specific actions:</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-2">
                              {ACTION_GROUPS[permGroup].map((action) => (
                                <div key={action} className="flex items-center space-x-2 py-1 hover:bg-accent/50 px-2 rounded-md">
                                  <Checkbox
                                    id={action}
                                    checked={permissions.includes(action)}
                                    onCheckedChange={() => togglePermission(action)}
                                    disabled={!permissions.includes(permGroup)}
                                  />
                                  <Label htmlFor={action} className="text-sm text-foreground cursor-pointer">
                                    {formatPermissionName(action)}
                                  </Label>
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        )
                      )}
                    </Card>
                    {index < VIEW_PERMISSIONS.length - 1 && <Separator className="my-3" />}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          <DialogFooter className="pt-4 flex justify-end">
            <Button type="submit" className="bg-primary hover:bg-primary/90 text-primary-foreground w-full sm:w-auto">
              {defaultValues?._id ? "Update Role" : "Create Role"}
            </Button>
          </DialogFooter>
        </form>
      </CardContent>
    </Card>
  );
}
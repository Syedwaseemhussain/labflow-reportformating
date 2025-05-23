import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/components/ui/use-toast"; // Corrected import path
import { apiClient } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"; // For better grouping
import { Separator } from "@/components/ui/separator"; // For visual separation
import { useAuth } from "@/contexts/AuthContext";


const VIEW_PERMISSIONS = [
  "view_dashboard", // Added for completeness if needed, though not in ACTION_GROUPS
  "view_patients",
  "view_tests",
  "view_reports",
  "view_finance",
  "view_settings",
  "view_users",
  "view_referrals"
];

const ACTION_GROUPS: Record<string, string[]> = {
  view_patients: ["add_patient", "edit_patient", "delete_patient"],
  view_tests: ["add_test", "edit_test_catalog", "process_test", "approve_result"], // Added more granular test actions
  view_reports: ["generate_report", "share_report"], // Added report actions
  view_finance: ["edit_invoice", "view_transactions", "manage_pricing"], // Added finance actions
  view_settings: ["edit_lab_details", "manage_integrations"], // Added settings actions
  view_users: ["create_user", "update_user", "delete_user", "assign_roles"], // Reordered and added delete_user
  view_referrals: ["add_referral", "edit_referral", "delete_referral"] // Added referral actions
};

// Helper to format permission names for display
const formatPermissionName = (perm: string): string => {
  return perm
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase()); // Capitalize each word
};

export function RoleForm({ defaultValues = null, onSuccess }: {
  defaultValues?: { _id?: string; name?: string; permissions?: string[] } | null;
  onSuccess?: () => void;
}) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [permissions, setPermissions] = useState<string[]>(defaultValues?.permissions || []);
  const { register, handleSubmit, setValue, formState: { errors } } = useForm<{ name: string }>({
    defaultValues: { name: defaultValues?.name || "" },
  });

  useEffect(() => {
    if (defaultValues) {
      setValue("name", defaultValues.name || "");
      setPermissions(defaultValues.permissions || []);
    }
  }, [defaultValues, setValue]);

  const togglePermission = (perm: string) => {
    setPermissions((prev) => {
      const newPermissions = prev.includes(perm)
        ? prev.filter((p) => p !== perm)
        : [...prev, perm];

      // If a "view_*" permission is unchecked, also uncheck its related actions
      if (VIEW_PERMISSIONS.includes(perm) && !newPermissions.includes(perm)) {
        const actionsToUncheck = ACTION_GROUPS[perm] || [];
        return newPermissions.filter(p => !actionsToUncheck.includes(p));
      }
      
      // If an action is checked, ensure its parent "view_*" permission is also checked
      if (!VIEW_PERMISSIONS.includes(perm) && newPermissions.includes(perm)) {
          const parentViewPerm = Object.keys(ACTION_GROUPS).find(viewPerm => ACTION_GROUPS[viewPerm]?.includes(perm));
          if (parentViewPerm && !newPermissions.includes(parentViewPerm)) {
            newPermissions.push(parentViewPerm);
          }
      }
      return newPermissions;
    });
  };

  const onSubmitHandler = async (values: { name: string }) => {

    const payload = {
      name: values.name.trim(), // No need to toLowerCase here, can be done on backend or based on policy
      permissions,
      lab: user?.labId,
    };

    if (!payload.name) {
        toast({ title: "Role name is required", variant: "destructive"});
        return;
    }
    if (payload.permissions.length === 0) {
        toast({ title: "At least one permission is required", variant: "destructive"});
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
        <ScrollArea className="h-[350px] w-full rounded-md border p-1">
          <CardContent className="p-4 space-y-5">
            {VIEW_PERMISSIONS.map((permGroup, index) => (
              <div key={permGroup}>
                <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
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
                  {permissions.includes(permGroup) && ACTION_GROUPS[permGroup] && (
                    <CardContent className="pt-3 pb-4 px-4">
                      <p className="text-xs font-medium text-muted-foreground mb-2 ml-1">Specific actions:</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2 pl-2">
                        {ACTION_GROUPS[permGroup].map((action) => (
                          <div key={action} className="flex items-center space-x-2 py-1 hover:bg-accent/50 px-2 rounded-md transition-colors">
                            <Checkbox
                              id={action}
                              checked={permissions.includes(action)}
                              onCheckedChange={() => togglePermission(action)}
                              className="data-[state=checked]:bg-secondary data-[state=checked]:border-secondary"
                            />
                            <Label htmlFor={action} className="text-sm text-foreground cursor-pointer">
                              {formatPermissionName(action)}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  )}
                </Card>
                {index < VIEW_PERMISSIONS.length - 1 && <Separator className="my-3" />}
              </div>
            ))}
          </CardContent>
        </ScrollArea>
      </div>

      <DialogFooter className="pt-2">
        <Button type="submit" className="bg-primary hover:bg-primary/90 text-primary-foreground">
          {defaultValues?._id ? "Update Role" : "Create Role"}
        </Button>
      </DialogFooter>
    </form>
  );
}
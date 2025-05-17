
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/components/ui/use-toast";
import { apiClient } from "@/lib/api";

const VIEW_PERMISSIONS = [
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
  view_tests: ["add_test", "process_test"],
  view_finance: ["edit_invoice"],
  view_users: ["assign_roles", "create_user", "update_user"]
};

export function RoleForm({ defaultValues = null, onSuccess }: any) {
  const { toast } = useToast();
  const [permissions, setPermissions] = useState<string[]>([]);
  const form = useForm({ defaultValues: { name: "" } });

  useEffect(() => {
    if (defaultValues) {
      form.setValue("name", defaultValues.name || "");
      setPermissions(defaultValues.permissions || []);
    }
  }, [defaultValues]);

  const togglePermission = (perm: string) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const onSubmit = async (values: any) => {
    const payload = {
      name: values.name.trim().toLowerCase(),
      permissions,
    };

    try {
      if (defaultValues && defaultValues._id) {
        await apiClient.patch("/roles/" + defaultValues._id, payload);
        toast({ title: "Role updated" });
      } else {
        await apiClient.post("/roles", payload);
        toast({ title: "Role created" });
      }

      onSuccess?.();
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.response?.data?.message || "Something went wrong",
        variant: "destructive",
      });
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-2">
        <Label>Role Name</Label>
        <Input {...form.register("name", { required: true })} />
      </div>

      <div className="space-y-3">
        <Label className="text-sm font-semibold text-muted-foreground">Permissions</Label>
        <ScrollArea className="h-[300px] border rounded-md p-4 space-y-4">
          {VIEW_PERMISSIONS.map((perm) => (
            <div key={perm} className="space-y-1">
              <div className="flex items-center space-x-2 font-medium text-base">
                <Checkbox
                  id={perm}
                  checked={permissions.includes(perm)}
                  onCheckedChange={() => togglePermission(perm)}
                />
                <Label htmlFor={perm}>
                  {perm.replace(/_/g, " ").replace("view ", "View ")}
                </Label>
              </div>

              {permissions.includes(perm) && ACTION_GROUPS[perm] && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pl-6 pt-2">
                  {ACTION_GROUPS[perm].map((action) => (
                    <div key={action} className="flex items-center space-x-2 text-sm">
                      <Checkbox
                        id={action}
                        checked={permissions.includes(action)}
                        onCheckedChange={() => togglePermission(action)}
                      />
                      <Label htmlFor={action} className="capitalize">
                        {action.replace(/_/g, " ")}
                      </Label>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </ScrollArea>
      </div>

      <DialogFooter>
        <Button type="submit">{defaultValues ? "Update" : "Create"}</Button>
      </DialogFooter>
    </form>
  );
}

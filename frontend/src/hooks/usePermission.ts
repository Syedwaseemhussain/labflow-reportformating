import { useAuth } from "@/contexts/AuthContext";
import { Permission } from "@/types/permissions";

export function usePermission() {
  const { user } = useAuth();

  const hasPermission = (
    permission: Permission | Permission[],
    options?: { requireAll?: boolean }

  ): boolean => {
    if (!user || !user.role) return false;

    const perms: Permission[] = user.role.permissions ?? [];

    // 🔥 SUPERADMIN = FULL ACCESS
    if (user.sessionType === "superadmin") return true;

    // 🔥 OWNER = FULL ACCESS
    if (user.role.name.toLowerCase() === "owner") return true;


    if (Array.isArray(permission)) {
      return options?.requireAll
        ? permission.every(p => perms.includes(p))
        : permission.some(p => perms.includes(p));
    }

    return perms.includes(permission);
  };

  return { hasPermission };
}

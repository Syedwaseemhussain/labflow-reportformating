import { useAuth } from "@/contexts/AuthContext";
import { normalizeRole } from "@/lib/normalizeRole";

export function usePermission() {
  const { user } = useAuth();

  const hasPermission = (permission: string): boolean => {
    if (!user?.role) return false;

    const roleName = normalizeRole(user.role); // e.g., "Owner" → "owner"
    const perms = typeof user.role === "object" ? user.role.permissions || [] : [];

    if (roleName === "owner") return true;

    return perms.includes(permission);
  };

  return { hasPermission };
}

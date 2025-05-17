import { usePermission } from "@/hooks/usePermission";

export function IfHasPermission({
  permission,
  children,
}: {
  permission: string;
  children: React.ReactNode;
}) {
  const { hasPermission } = usePermission();
  return hasPermission(permission) ? <>{children}</> : null;
}

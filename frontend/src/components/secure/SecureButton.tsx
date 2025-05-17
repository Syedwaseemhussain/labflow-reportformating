import { Button, ButtonProps } from "@/components/ui/button";
import { usePermission } from "@/hooks/usePermission";
import { actionPermissions } from "@/constants/actionPermissions";

interface SecureButtonProps extends ButtonProps {
  action: keyof typeof actionPermissions;
}

export function SecureButton({ action, ...props }: SecureButtonProps) {
  const { hasPermission } = usePermission();
  const permission = actionPermissions[action];

  if (!permission || !hasPermission(permission)) return null;

  return <Button {...props} />;
}

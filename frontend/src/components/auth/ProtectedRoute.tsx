import { ReactNode } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { usePermission } from "@/hooks/usePermission";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ShieldAlert } from "lucide-react";

interface ProtectedRouteProps {
  children: ReactNode;

  /** Single permission or list */
  permission?: string | string[];

  /** Alternative naming support */
  permissions?: string[];

  /** Require ALL permissions when list is passed */
  requireAll?: boolean;

  /** Optional custom forbidden UI */
  fallback?: ReactNode;
}

export function ProtectedRoute({
  children,
  permission,
  permissions,
  requireAll = false,
  fallback,
}: ProtectedRouteProps) {
  const { user, hydrated } = useAuth();
  const { hasPermission } = usePermission();
  const location = useLocation();
  const navigate = useNavigate();

  const requiredPerms =
    permission ??
    (permissions && permissions.length > 0 ? permissions : undefined);

  /* ----------------------------------------
     1️⃣ Wait for hydration
  ---------------------------------------- */
  if (!hydrated) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground">
            Checking permissions...
          </p>
        </div>
      </div>
    );
  }

  /* ----------------------------------------
     2️⃣ Not logged in → login
  ---------------------------------------- */
  if (!user) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  /* ----------------------------------------
     3️⃣ Permission decision
  ---------------------------------------- */
  const allowed =
    !requiredPerms ||
    hasPermission(requiredPerms, { requireAll });

  if (!allowed) {
    if (fallback) return <>{fallback}</>;

    return (
      <div className="container flex min-h-[80vh] flex-col items-center justify-center">
        <Alert variant="destructive" className="max-w-md">
          <ShieldAlert className="h-5 w-5" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You don’t have permission to access this page.
            {requiredPerms && (
              <div className="mt-2 text-sm">
                Required:&nbsp;
                {Array.isArray(requiredPerms)
                  ? requiredPerms.join(", ")
                  : requiredPerms}
              </div>
            )}
          </AlertDescription>
        </Alert>

        <div className="mt-6 flex gap-4">
          <Button variant="outline" onClick={() => navigate(-1)}>
            Go Back
          </Button>
          <Button variant="default" onClick={() => navigate("/lab/dashboard")}>
            Go to Dashboard
          </Button>
        </div>

        <div className="mt-8 text-sm text-muted-foreground">
          Contact your administrator if you believe this is an error.
        </div>
      </div>
    );
  }

  return <>{children}</>;
}


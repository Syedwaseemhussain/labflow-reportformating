// src/auth/ProtectedRoute.tsx
import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { usePermission } from "@/hooks/usePermission";

interface ProtectedRouteProps {
  children: ReactNode;
  permission?: string; // NEW: permission check instead of roles
}

export function ProtectedRoute({ children, permission }: ProtectedRouteProps) {
  const { user, token, isLoading } = useAuth();
  const { hasPermission } = usePermission();
  const location = useLocation();

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  if (!user || !token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (permission && !hasPermission(permission)) {
    return <Navigate to="/unauthorized" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

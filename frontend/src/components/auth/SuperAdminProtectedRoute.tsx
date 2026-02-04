// components/auth/SuperAdminProtectedRoute.tsx
import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";


interface SuperAdminProtectedRouteProps {
    children: React.ReactNode;
    requirePermission?: string;
}

export const SuperAdminProtectedRoute = ({
    children,
    requirePermission
}: SuperAdminProtectedRouteProps) => {
    const { user, hydrated } = useAuth();


    if (!hydrated) {
        return <div>Checking authentication...</div>;
    }

    if (!user || user.sessionType !== "superadmin") {
        return <Navigate to="/login" replace />;
    }

    // ✅ Permission check
    if (requirePermission && !user.role.permissions.includes(requirePermission)) {
        console.log('❌ Permission denied:', requirePermission);
        return <Navigate to="/unauthorized" replace />;
    }

    return children;
};

export default SuperAdminProtectedRoute;
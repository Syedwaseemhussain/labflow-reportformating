// components/auth/SuperAdminProtectedRoute.tsx
import { useSuperAdminAuth } from "@/contexts/DummySuperAdminAuthContext";
import { Navigate } from "react-router-dom";

interface SuperAdminProtectedRouteProps {
    children: React.ReactNode;
    requirePermission?: string;
}

export const SuperAdminProtectedRoute = ({
    children,
    requirePermission
}: SuperAdminProtectedRouteProps) => {
    const { user, isAuthenticated, hydrated } = useSuperAdminAuth();

    console.log('🛡️ SuperAdmin Route Check:', {
        isAuthenticated,
        user: user?.email,
        permissions: user?.role?.permissions
    });

    if (!hydrated) {
        return <div>Checking authentication...</div>;
    }

    if (!isAuthenticated || !user) {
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
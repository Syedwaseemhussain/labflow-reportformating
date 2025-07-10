import { useSuperAdminAuth } from "@/contexts/DummySuperAdminAuthContext";
import { Navigate } from "react-router-dom";

const SuperAdminProtectedRoute = ({ permission, children }) => {
  const { user } = useSuperAdminAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (permission && !user.role.permissions.includes(permission)) {
    return <Navigate to="/unauthorized" replace />;
  }
  return children;
};

export default SuperAdminProtectedRoute;

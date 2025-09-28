import { Dashboard } from "@/components/dashboard/OwnerDashboard";
import SuperAdminDashboard from "@superadmin/pages/SuperAdminDashboard";

// Fallback
const DefaultDashboard = () => <div className="p-4">No Dashboard Configured</div>;

export const roleDashboardMap: Record<string, React.FC<any>> = {
  owner: Dashboard,
  receptionist: Dashboard,
  technician: Dashboard,
  labDoctor: Dashboard,
  finance: Dashboard,
  manager: Dashboard,
  commissionDoctor: Dashboard,
  superadmin: SuperAdminDashboard,
};

export { DefaultDashboard };

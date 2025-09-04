import {ReceptionistDashboard} from "@/components/dashboard/ReceptionistDashboard";
import {TechnicianDashboard} from "@/components/dashboard/TechnicianDashboard";
import {ManagerDashboard} from "@/components/dashboard/ManagerDashboard";
import {OwnerDashboard} from "@/components/dashboard/OwnerDashboard";
import SuperAdminDashboard from '@superadmin/pages/SuperAdminDashboard';


// Fallback component
const DefaultDashboard = () => <div className="p-4">No Dashboard Configured</div>;

export const roleDashboardMap: Record<string, React.FC> = {
  receptionist: ReceptionistDashboard,
  technician: TechnicianDashboard,
  manager: ManagerDashboard,
  owner: OwnerDashboard,
  superadmin: SuperAdminDashboard,
};

export { DefaultDashboard };

import { useAuth } from "@/contexts/AuthContext";

import { ReceptionistDashboard } from "./ReceptionistDashboard";
import { TechnicianDashboard } from "./TechnicianDashboard";
import { ManagerDashboard } from "./ManagerDashboard";
import { OwnerDashboard } from "./OwnerDashboard";

export function RoleBasedDashboard() {
  const { user } = useAuth();

  if (!user) return null;

  switch (user.role) {
    case "receptionist":
      return <ReceptionistDashboard />;
    case "technician":
      return <TechnicianDashboard />;
    case "manager":
      return <ManagerDashboard />;
    case "owner":
      return <OwnerDashboard />;
    default:
      return <div>Unknown role: {user.role}</div>;
  }
}

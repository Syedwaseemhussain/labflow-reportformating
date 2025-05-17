import { useAuth } from "@/contexts/AuthContext";
import { roleDashboardMap } from "@/constants/roleDashboardMap";
import { normalizeRole } from "@/lib/normalizeRole";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RoleBasedDashboard() {
  const { user } = useAuth();

  if (!user) return null;

  const roleName = normalizeRole(user.role);
  const DashboardComponent = roleDashboardMap[roleName];

  if (!DashboardComponent) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Dashboard Configured</CardTitle>
        </CardHeader>
        <CardContent>
          No dashboard component is mapped for role: <strong>{roleName}</strong>
        </CardContent>
      </Card>
    );
  }

  return <DashboardComponent />;
}

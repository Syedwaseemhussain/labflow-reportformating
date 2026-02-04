import { useAuth } from "@/contexts/AuthContext";
import { roleDashboardMap } from "@/constants/roleDashboardMap";
import { normalizeRole } from "@/lib/normalizeRole";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RoleBasedDashboard() {
  const { user } = useAuth();

 // if (!user) return null;

  const roleName = normalizeRole(user.role); // e.g. "owner", "receptionist"
  const DashboardComponent = roleDashboardMap[roleName];

  if (!DashboardComponent) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Welcome, {user.name}</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          You are logged in, but no dashboard is configured for your role
          <strong>{roleName ? ` (${roleName})` : ""}</strong>.
        </CardContent>
      </Card>
    );
  }

  return <DashboardComponent />;
}

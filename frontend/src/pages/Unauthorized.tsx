import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function Unauthorized() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 text-center">
      <div className="space-y-4 max-w-md">
        <div className="mx-auto bg-yellow-100 p-3 rounded-full w-16 h-16 flex items-center justify-center">
          <Shield className="h-8 w-8 text-yellow-600" />
        </div>
        <h1 className="text-2xl font-bold">Access Denied</h1>
        <p className="text-muted-foreground">
          {user
            ? `Your current role (${user.role}) does not have permission to access this resource.`
            : "You must be logged in to access this resource."}
        </p>
        <div className="pt-4">
          <Button asChild className="mx-auto">
            <Link to="/dashboard">Return to Dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

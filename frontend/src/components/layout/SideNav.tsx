import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { navItems } from "@/constants/navItems";
import { normalizeRole } from "@/lib/normalizeRole"; // ✅ Make sure this is imported
import { LogOut, Activity } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {useLabProfile} from "@/hooks/useLabProfile";   

export function SideNav() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  // ✅ Get lab type via hook
  const { lab } = useLabProfile();
  const labType = lab?.departments;
  const items = navItems(labType);
  console.log(labType);

  // ✅ Normalize role
  const roleName = normalizeRole(user?.role);
  const permissions =
    roleName === "owner" ? items.map((i) => i.permission).filter(Boolean) : user?.role?.permissions || [];



  const filteredNavItems = items.filter((item) =>
    !item.permission || permissions.includes(item.permission)
  );

  const handleLogout = () => {
    logout();
    toast({ title: "Logged out", description: "Session ended." });
    navigate("/login");
  };

  return (
    <div className="h-screen flex flex-col border-r bg-background text-foreground p-4 w-64">
      <div className="flex items-center gap-2 mb-8 pl-2">
        <div className="bg-primary text-primary-foreground p-1 rounded">
          <Activity size={22} className="stroke-[2.5px]" />
        </div>
        <h1 className="font-bold text-xl">LabFlow</h1>
      </div>

      <nav className="space-y-1 flex-1">
        {filteredNavItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground",
              location.pathname === item.path
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground"
            )}
          >
            <item.icon className="h-5 w-5" />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>

      <div className="border-t pt-4 mt-auto">
        <Button
          variant="outline"
          className="w-full justify-start text-muted-foreground hover:text-destructive"
          onClick={handleLogout}
        >
          <LogOut className="mr-2 h-4 w-4" /> Logout
        </Button>
      </div>
    </div>
  );
}

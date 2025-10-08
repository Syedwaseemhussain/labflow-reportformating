import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { navItems, superAdminNavItems } from "@/constants/navItems";
import { LogOut, Activity } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLabProfile } from "@/hooks/useLabProfile";
import { normalizeRole } from "@/lib/normalizeRole";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip";


export function SideNav() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { lab } = useLabProfile();
  const labType = lab?.departments;

  // Super admin logic
  const rolePermissions = user?.role?.permissions || [];
  const isSuperAdmin = rolePermissions.includes("super_admin_access");
  const navToRender = isSuperAdmin ? superAdminNavItems : navItems(labType);

  // Owner logic — sari nav permissions do, baqi sab ko backend se
  const roleName = normalizeRole(user?.role);
  const permissions =
    roleName === "owner"
      ? navToRender.map(i => i.permission).filter(Boolean)
      : rolePermissions;

  // Filter nav items based on permissions
  const filteredNavItems = navToRender.filter(
    (item) => !item.permission || permissions.includes(item.permission)
  );
  // console.log("user:", user);
  // console.log("isSuperAdmin:", isSuperAdmin);
  // console.log("navToRender:", navToRender);
  // console.log("permissions:", permissions);
  // console.log("filteredNavItems:", filteredNavItems);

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
        <h1 className="font-bold text-xl">LabFlow³⁶⁰</h1>
      </div>

      <nav className="space-y-1 flex-1">
        <TooltipProvider delayDuration={150}>
          {filteredNavItems.map((item) => (
            <Tooltip key={item.path}>
              <TooltipTrigger asChild>
                <Link
                  to={item.path}
                  className={cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground",
                    location.pathname === item.path
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground"
                  )}
                >
                  <item.icon className="h-5 w-5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              </TooltipTrigger>

              {item.tooltip && (
                <TooltipContent side="right" className="text-xs max-w-[180px]">
                  {item.tooltip}
                </TooltipContent>
              )}
            </Tooltip>
          ))}
        </TooltipProvider>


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

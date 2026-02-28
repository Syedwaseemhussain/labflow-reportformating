import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { navItems, superAdminNavItems } from "@/constants/navItems";
import { LogOut, Activity, Settings, ChevronDown } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useLabProfile } from "@/hooks/useLabProfile";
import { normalizeRole } from "@/lib/normalizeRole";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";


export function SideNav() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { lab } = useLabProfile();
  const labType = lab?.departments;
  const APP_VERSION =
    import.meta.env.VITE_APP_VERSION || "1.0.0";

  // Super admin logic
  const rolePermissions = user?.role?.permissions || [];
  const isSuperAdmin = rolePermissions.includes("super_admin_access");
  const navToRender = isSuperAdmin ? superAdminNavItems : navItems(labType);

  // Owner logic
  const roleName = normalizeRole(user?.role);
  const permissions =
    roleName === "owner"
      ? navToRender.map(i => i.permission).filter(Boolean)
      : rolePermissions;

  // Filter nav items based on permissions
  const filteredNavItems = navToRender.filter(
    (item) => !item.permission || permissions.includes(item.permission)
  );

  const handleLogout = () => {
    logout();
    toast({ title: "Logged out", description: "Session ended." });
    navigate("/login");
  };

  // ✅ Settings ke liye special handling
  const isSettingsActive = location.pathname === "/settings";
  const currentSettingsTab = location.hash.replace('#', '') || 'profile';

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
          {filteredNavItems.map((item) => {
            const isActive = location.pathname === item.path;

            // ✅ Agar item ke subItems hain to dropdown show karein + direct navigation
            if (item.subItems && item.subItems.length > 0) {
              return (
                <div key={item.path} className="relative group">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      {/* ✅ MAIN NAVIGATION BUTTON - Page navigate karega */}
                      <Button
                        variant="ghost"
                        className={cn(
                          "w-full justify-start rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground",
                          isActive
                            ? "bg-accent text-accent-foreground"
                            : "text-muted-foreground"
                        )}
                        onClick={() => navigate(item.path)}
                      >
                        <div className="flex items-center gap-3 w-full">
                          <item.icon className="h-5 w-5 shrink-0" />
                          <span className="truncate flex-1 text-left">{item.label}</span>
                        </div>
                      </Button>
                    </TooltipTrigger>

                    {item.tooltip && (
                      <TooltipContent side="right" className="text-xs max-w-[180px]">
                        {item.tooltip}
                      </TooltipContent>
                    )}
                  </Tooltip>

                  {/* ✅ DROPDOWN TRIGGER BUTTON - Separate for dropdown only */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <ChevronDown className="h-3 w-3" />
                      </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align="start" className="w-56">
                      {item.subItems.map((subItem) => (
                        <DropdownMenuItem
                          key={subItem.path}
                          onClick={() => navigate(subItem.path)}
                          className="flex flex-col items-start py-2"
                        >
                          <span className="font-medium">{subItem.label}</span>
                          <span className="text-xs text-muted-foreground mt-0.5">
                            {subItem.description || subItem.tooltip}
                          </span>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              );
            }

            // ✅ Regular nav items (jo subItems nahi rakhte)
            return (
              <Tooltip key={item.path}>
                <TooltipTrigger asChild>
                  <Link
                    to={item.path}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground",
                      isActive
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
            );
          })}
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

        {/* App Version */}
        <div className="mt-3 text-xs text-center text-muted-foreground opacity-70">
          Version {APP_VERSION}
        </div>
      </div>
    </div>
  );
}


import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Activity,
  FileText,
  Home,
  Users,
  CalendarClock,
  DollarSign,
  Bell,
  Settings,
  LogOut,
  ClipboardList,
  BadgeAlert,
  FlaskConical,
  UserPlus,
  UserCog,
  Package,
  Stethoscope,
  Banknote as Banks,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
}

const navItems: NavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: Home,
    roles: ["receptionist", "technician", "manager", "owner"],
  },

  {
    title: "Test Management",
    href: "/tests",
    icon: Activity,
    roles: ["technician", "manager", "owner"],
  },

  {
    title: "Create Test",
    href: "/test-creation",
    icon: FlaskConical,
    roles: ["manager", "owner"],
  },

  {
    title: "Reports",
    href: "/reports",
    icon: FileText,
    roles: ["receptionist", "manager", "owner"],
  },
  {
    title: "Patients",
    href: "/patients",
    icon: Users,
    roles: ["receptionist", "manager", "owner"],
  },

  {
      title: "Finance",
      href: "/finance",
      icon: DollarSign,
      roles: ["manager", "owner"],
  },

  {
      title: "Doctor Referrals",
      href: "/doctor-referrals",
      icon: Stethoscope,
      roles: ["manager", "owner"],
  },

 /* {
        title: "Banks Management",
        href: "/banks-card-discount",
        icon: Banks,
        roles: ["manager", "owner", "receptionist"],
    },*/

  {
      title: "User Management",
      href: "/user-management",
      icon: UserCog,
      roles: ["owner"],
    },

    {
      title: "Settings",
      href: "/settings",
      icon: Settings,
      roles: ["manager", "owner"],
    },
    /*
  {
    title: "Appointments",
    href: "/appointments",
    icon: CalendarClock,
    roles: ["receptionist", "manager", "owner"],
  },
  {
    title: "Sample Collection",
    href: "/samples",
    icon: ClipboardList,
    roles: ["technician", "manager"],
  },
  {
    title: "Quality Control",
    href: "/quality",
    icon: BadgeAlert,
    roles: ["technician", "manager", "owner"],
  },

  {
    title: "Notifications",
    href: "/notifications",
    icon: Bell,
    roles: ["receptionist", "technician", "manager", "owner"],
  },


  {
    title: "Inventory",
    href: "/inventory",
    icon: Package,
    roles: ["manager", "owner", "technician"],
  }, */

];

export function SideNav() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogout = () => {
    logout();
    toast({
      title: "Logged out successfully",
      description: "You have been logged out of your account.",
    });
    navigate("/login");
  };

  // Filter nav items based on user role
  const filteredNavItems = navItems.filter((item) => user && item.roles.includes(user.role));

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
            key={item.href}
            to={item.href}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground",
              location.pathname === item.href
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground"
            )}
          >
            <item.icon className="h-5 w-5" />
            <span>{item.title}</span>
          </Link>
        ))}
      </nav>

      <div className="border-t pt-4 mt-auto">
        <Button
          variant="outline"
          className="w-full justify-start text-muted-foreground hover:text-destructive"
          onClick={handleLogout}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </Button>
      </div>
    </div>
  );
}

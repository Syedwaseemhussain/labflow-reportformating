import { useState } from "react";
import {
  Bell,
  Search,
  User,
  LogOut,
  Settings,
  UserCircle,
  Menu,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { Separator } from "@/components/ui/separator";

interface TopBarProps {
  className?: string;
  onToggleSidebar?: () => void;
}

export function TopBar({ className = '', onToggleSidebar }: TopBarProps) {
  const [notifications, setNotifications] = useState(3);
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

  const navigateToProfile = () => {
    navigate("/lab/profile");
  };

  const navigateToSettings = () => {
    navigate("/lab/settings");
  };

  const clearNotifications = () => {
    setNotifications(0);
    toast({
      title: "Notifications cleared",
      description: "All notifications have been marked as read.",
    });
  };

  const getRoleName = (role: string) => {
    switch (role) {
      case "receptionist":
        return "Receptionist";
      case "technician":
        return "Technician";
      case "manager":
        return "Manager";
      case "owner":
        return "Lab Owner";
      default:
        return role;
    }
  };

  return (
    <div className={`flex items-center justify-between px-4 py-2 shadow-sm bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 ${className}`}>
      {/* ☰ Mobile Hamburger */}
      <button
        className="md:hidden text-gray-700 dark:text-gray-300 focus:outline-none hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md p-1 transition-colors"
        onClick={onToggleSidebar}
      >
        <Menu className="w-6 h-6" />
      </button>

      {/* Placeholder Title or Logo */}
      <div className="text-lg font-semibold text-gray-800 dark:text-white">LabFlow³⁶⁰</div>

      <div className="flex items-center gap-3">
        {/* 🔔 Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger className="relative p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <Bell className="w-5 h-5 text-gray-700 dark:text-gray-300" />
            {notifications > 0 && (
              <Badge className="absolute -top-1 -right-1 text-xs bg-red-500 text-white dark:bg-red-600">
                {notifications}
              </Badge>
            )}
          </DropdownMenuTrigger>
          <DropdownMenuContent className="dark:bg-gray-800 dark:border-gray-700">
            <DropdownMenuLabel className="dark:text-white">Notifications</DropdownMenuLabel>
            <DropdownMenuItem 
              onClick={clearNotifications}
              className="dark:text-gray-300 dark:hover:bg-gray-700 dark:focus:bg-gray-700"
            >
              Clear All
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* 👤 Profile Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-1 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <UserCircle className="w-6 h-6 text-gray-700 dark:text-gray-300" />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="dark:bg-gray-800 dark:border-gray-700 w-56">
            <DropdownMenuLabel className="dark:text-white">
              {user?.name || "User"}
            </DropdownMenuLabel>
            <DropdownMenuItem 
              disabled 
              className="dark:text-gray-400 dark:focus:bg-transparent"
            >
              {getRoleName(user?.role?.name || "Role")}
            </DropdownMenuItem>
            <DropdownMenuSeparator className="dark:bg-gray-700" />
            <DropdownMenuItem 
              onClick={navigateToProfile}
              className="dark:text-gray-300 dark:hover:bg-gray-700 dark:focus:bg-gray-700"
            >
              <User className="mr-2 h-4 w-4" /> Profile
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={navigateToSettings}
              className="dark:text-gray-300 dark:hover:bg-gray-700 dark:focus:bg-gray-700"
            >
              <Settings className="mr-2 h-4 w-4" /> Settings
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={handleLogout}
              className="dark:text-gray-300 dark:hover:bg-gray-700 dark:focus:bg-gray-700 text-red-600 dark:text-red-400"
            >
              <LogOut className="mr-2 h-4 w-4" /> Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
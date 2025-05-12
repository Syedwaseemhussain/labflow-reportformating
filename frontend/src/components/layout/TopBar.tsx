import { useState } from "react";
import { Bell, Search, User, LogOut, Settings, UserCircle } from "lucide-react";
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
import { useUser } from "@/contexts/UserContext";
import { useToast } from "@/components/ui/use-toast";
import { Separator } from "@/components/ui/separator";

export function TopBar() {
  const [notifications, setNotifications] = useState(3);
  const { user, logout } = useUser();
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
    navigate("/profile");
  };

  const navigateToSettings = () => {
    navigate("/settings");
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
      case "receptionist": return "Receptionist";
      case "technician": return "Lab Technician";
      case "manager": return "Lab Manager";
      case "owner": return "Lab Owner";
      default: return role;
    }
  };

  return (
    <div className="flex h-16 items-center justify-between border-b px-6 bg-background text-foreground">
      <div className="flex items-center gap-4 lg:gap-6">
        <div className="w-60">
          <form>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search lab resources..."
                className="w-full bg-background pl-8 md:w-[200px] lg:w-[280px]"
              />
            </div>
          </form>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="relative hover:bg-blue-50 transition-colors">
              <Bell className="h-5 w-5" />
              {notifications > 0 && (
                <Badge
                  className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center"
                  variant="destructive"
                >
                  {notifications}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[300px]">
            <div className="flex items-center justify-between px-2 py-1.5">
              <DropdownMenuLabel>Notifications</DropdownMenuLabel>
              {notifications > 0 && (
                <Button variant="ghost" size="sm" onClick={clearNotifications} className="text-xs h-8">
                  Clear All
                </Button>
              )}
            </div>
            <DropdownMenuSeparator />
            <div className="max-h-[300px] overflow-auto">
              {notifications > 0 ? (
                <>
                  <DropdownMenuItem className="flex flex-col items-start cursor-pointer hover:bg-blue-50">
                    <p className="font-medium">New test results available</p>
                    <p className="text-sm text-muted-foreground">Patient: John Doe - 15 minutes ago</p>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="flex flex-col items-start cursor-pointer hover:bg-blue-50">
                    <p className="font-medium">Test sample arriving</p>
                    <p className="text-sm text-muted-foreground">Scheduled for 2:30 PM today</p>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="flex flex-col items-start cursor-pointer hover:bg-blue-50">
                    <p className="font-medium">Report pending approval</p>
                    <p className="text-sm text-muted-foreground">For patient: Sarah Smith - 1 hour ago</p>
                  </DropdownMenuItem>
                </>
              ) : (
                <div className="py-4 px-2 text-center text-muted-foreground">
                  No new notifications
                </div>
              )}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative hover:bg-blue-50 transition-colors">
              <User className="h-5 w-5" />
              <div className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-green-500 border-2 border-white"></div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[220px]">
            <div className="flex flex-col space-y-2 p-2">
              <DropdownMenuLabel className="flex flex-col p-0">
                <span className="font-semibold text-base">{user?.name || "Guest"}</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {user ? getRoleName(user.role) : "Not logged in"}
                </span>
              </DropdownMenuLabel>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={navigateToProfile} className="cursor-pointer gap-2">
              <UserCircle className="h-4 w-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={navigateToSettings} className="cursor-pointer gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-500 cursor-pointer">
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
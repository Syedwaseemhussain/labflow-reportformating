import { useState, useEffect } from "react";
import { SideNav } from "./SideNav";
import { TopBar } from "./TopBar";
import { useLocation } from "react-router-dom";

interface DashboardLayoutProps {
  children: React.ReactNode;
  fadeSidebar?: boolean;
  forceSettings?: boolean;
}

export function DashboardLayout({
  children,
  fadeSidebar = false,
  forceSettings = false,
}: DashboardLayoutProps) {
  const showSidebar = !forceSettings;
  const [sidebarOpen, setSidebarOpen] = useState(false);
   const location = useLocation();

    // ✅ Close sidebar on route change
    useEffect(() => {
      setSidebarOpen(false);
    }, [location.pathname]);


  return (
    <div className="flex h-screen flex-col md:flex-row bg-background">
      {/* Sidebar */}
      {showSidebar && (
        <div
          className={`${
            sidebarOpen ? "block" : "hidden"
          } md:block w-full md:w-64 bg-white shadow-md transition-all duration-300 ${
            fadeSidebar ? "opacity-50" : "opacity-100"
          }`}
        >
          <SideNav onLinkClick={() => setSidebarOpen(false)} />

        </div>
      )}

      {/* Main content */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <TopBar
          className={fadeSidebar ? "opacity-40 pointer-events-none select-none" : ""}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-8 py-4">
          {children}
        </main>
      </div>
    </div>
  );
}

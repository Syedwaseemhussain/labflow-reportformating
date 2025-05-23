import { SideNav } from "./SideNav";
import { TopBar } from "./TopBar";

export function DashboardLayout({ children, fadeSidebar = false, forceSettings = false }) {
  return (
    <div className="flex h-screen bg-background">
      {/* SideNav with optional fade/disable */}
      <SideNav className={fadeSidebar ? "opacity-40 pointer-events-none select-none"  : ""} />

      <div className="flex  flex-col flex-1 overflow-hidden">
        {/* TopBar with optional fade/disable */}
        <TopBar className={fadeSidebar ? "opacity-40 pointer-events-none select-none" : ""} />

        <main className="flex-1 overflow-y-auto px-6 ">
                  {children}
                </main>

        {/* Overlay message if forced onboarding */}

      </div>
    </div>
  );
}

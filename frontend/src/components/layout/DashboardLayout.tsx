import { SideNav } from "./SideNav";
import { TopBar } from "./TopBar";


interface DashboardLayoutProps {
  children: React.ReactNode;
  fadeSidebar?: boolean;
  forceSettings?: boolean;
}


export function DashboardLayout({ children, fadeSidebar = false, forceSettings = false }: DashboardLayoutProps)
{
      const showSidebar = !forceSettings;

  return (
    <div className="flex h-screen bg-background">

      {/* Conditionally render sidebar */}
           {showSidebar && (
                   <div className={`transition-all duration-300 ${fadeSidebar ? "opacity-50" : "opacity-100"}`}>
                     <SideNav />
                   </div>
                 )}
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

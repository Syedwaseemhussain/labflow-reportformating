import { useState, useEffect } from "react";
import { SideNav } from "./SideNav";
import { TopBar } from "./TopBar";
import { useLocation } from "react-router-dom";
import { LabExpiryBanner } from "@/components/LabExpiryBanner";
import { useAuth } from "@/contexts/AuthContext";
import { apiClient } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { RenewalModal } from "@/components/RenewalModal";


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
  const { user } = useAuth(); // Ya jo bhi tumhara user context hai
  const [lab, setLab] = useState<any>(null);
  const expiryDate = lab?.expiryDate;
  const expiryStatus = getLabExpiryStatus(expiryDate);
  const [renewModalOpen, setRenewModalOpen] = useState(false);



  useEffect(() => {
    async function fetchLabData() {
      try {
        if (user?.labId) {
          // Fetch lab profile (basic info)
          const profileRes = await apiClient.get(`/lab/${user.labId}/profile`);
          const labData = profileRes.data;

          // Fetch billing info
          const billingRes = await apiClient.get(`/billing/lab/${user.labId}`);
          const billingData = billingRes.data;

          // Merge expiry data from billing into lab object 🧩
          setLab({
            ...labData,
            expiryDate:
              billingData?.plan === "Trial"
                ? billingData.trialEndsAt
                : billingData.nextBillingDate ?? null,

            billingStatus: billingData?.status ?? "Trial",
            trialEndsAt: billingData?.trialEndsAt ?? null,
            nextBillingDate: billingData?.nextBillingDate ?? null,
          });

        }
      } catch (err) {
        console.error("Error fetching lab or billing info:", err);
        setLab(null);
      }
    }
    fetchLabData();
  }, [user?.labId]);




  // ✅ Close sidebar on route change
  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);


  return (
    <div className="flex h-screen flex-col md:flex-row bg-background relative">
      {/* Sidebar */}
      {showSidebar && !expiryStatus.isGraceOver && (
        <div
          className={`${sidebarOpen ? "block" : "hidden"} md:block w-full md:w-64 bg-white shadow-md transition-all duration-300 ${fadeSidebar ? "opacity-50" : "opacity-100"}`}
        >
          <SideNav onLinkClick={() => setSidebarOpen(false)} />
        </div>
      )}
      <div className="flex flex-col flex-1 overflow-hidden">
        <TopBar
          className={fadeSidebar ? "opacity-40 pointer-events-none select-none" : ""}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />
        {/* Banner */}
        {expiryDate && (
          <LabExpiryBanner
            labId={user?.labId}     // 📌 new
            expiryDate={lab?.expiryDate}
            onRenew={() => setRenewModalOpen(true)}
          />

        )}

        {/* Main Content Lock */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-8 py-4 relative">
          {expiryStatus.isGraceOver ? (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white bg-opacity-95">
              <div className="text-2xl font-bold text-red-600 mb-4">Your subscription and grace period have ended.</div>
              <div className="mb-6">Please renew your subscription to regain access.</div>
              <Button size="lg" className="bg-[#008080] hover:bg-[#008080]/90"
                onClick={() => setRenewModalOpen(true)}>
                Renew Now
              </Button>
            </div>
          ) : (
            children
          )}
        </main>
        {/* ✅ Renewal Modal yahan ho */}
        <RenewalModal
          open={renewModalOpen}
          onClose={() => setRenewModalOpen(false)}
          lab={lab}
          user={user}
        />
      </div>
    </div>
  );

}


//-----------------Expiry Calculation--------------
function getLabExpiryStatus(expiryDate?: string) {
  if (!expiryDate) {
    return {
      isExpiring: false,
      isExpired: false,
      isInGrace: false,
      isGraceOver: false,
      daysLeft: 0,
    };
  }

  const now = new Date();
  const expiry = new Date(expiryDate);
  const diffDays = Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const isExpired = diffDays < 0;
  const afterExpiryDays = Math.abs(diffDays);
  const GRACE_PERIOD_DAYS = 5;

  return {
    isExpiring: !isExpired && diffDays <= 15,
    isExpired,
    isInGrace: isExpired && afterExpiryDays <= GRACE_PERIOD_DAYS,
    isGraceOver: isExpired && afterExpiryDays > GRACE_PERIOD_DAYS,
    daysLeft: diffDays,
    graceDaysLeft: Math.max(0, GRACE_PERIOD_DAYS - afterExpiryDays),
  };
}


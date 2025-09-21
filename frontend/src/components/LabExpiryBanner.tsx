import { useState, useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RenewalModal } from "@/components/RenewalModal";


interface LabExpiryBannerProps {
  expiryDate: string;
  onRenew?: () => void;
}

export function LabExpiryBanner({ expiryDate, onRenew }: LabExpiryBannerProps) {
  const now = new Date();
  const expiry = new Date(expiryDate);
  const diffDays = Math.floor((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const GRACE_PERIOD_DAYS = 5;
  const afterExpiryDays = Math.abs(diffDays);
  const graceDaysLeft = Math.max(0, GRACE_PERIOD_DAYS - afterExpiryDays);
  const [renewModalOpen, setRenewModalOpen] = useState(false);

 

  const isExpired = diffDays < 0;
  const isInGrace = isExpired && afterExpiryDays <= GRACE_PERIOD_DAYS;
  const isGraceOver = isExpired && afterExpiryDays > GRACE_PERIOD_DAYS;

  if (!isExpired && diffDays > 15) return null;

  let bannerText = "";
  let bannerColor = "bg-yellow-100 text-yellow-800";
  if (!isExpired) {
    bannerText = `Your subscription is expiring in ${diffDays} days (${expiry.toLocaleDateString()})`;
    bannerColor = "bg-yellow-100 text-yellow-800";
  } else if (isInGrace) {
    bannerText = `Your subscription expired ${afterExpiryDays} days ago. Grace period: ${graceDaysLeft} days left. Please renew to avoid suspension.`;
    bannerColor = "bg-orange-100 text-orange-800";
  } else if (isGraceOver) {
    bannerText = "Your subscription and grace period have ended. Please renew to reactivate your lab.";
    bannerColor = "bg-red-100 text-red-800";
  }

  return (
    <div className={`flex items-center gap-2 px-4 py-3 rounded-md ${bannerColor}`}>
      <AlertTriangle className="w-5 h-5" />
      <span>{bannerText}</span>
      <Button
        size="sm"
        className="ml-auto bg-[#008080] hover:bg-[#008080]/90"
        onClick={onRenew}
      >
        Renew Now
      </Button>
    </div>
  );
}

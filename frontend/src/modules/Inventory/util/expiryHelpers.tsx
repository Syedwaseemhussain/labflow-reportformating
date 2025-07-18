import { Badge } from "@/components/ui/badge";
import { AlarmClock } from "lucide-react";
import { format } from "date-fns";
import React from "react";

const badgeBase =
  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 w-fit text-sm font-medium";

export function getExpiryStatus(expiryDate: string | Date): React.ReactNode {
  if (!expiryDate) return <span className="text-muted-foreground">—</span>;
  const today = new Date();
  const expiry = new Date(expiryDate);
  const days = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const dateStr = format(expiry, "MMM dd, yyyy");

  if (expiry < today)
    return (
      <div>
        <Badge className={`${badgeBase} bg-red-100 text-red-700`}>
          <span className="font-bold">Expired</span>
        </Badge>
        <div className="text-xs text-muted-foreground italic mt-0.5">
          (Expired: {dateStr})
        </div>
      </div>
    );

  if (days <= 30)
    return (
      <div>
        <Badge className={`${badgeBase} bg-orange-100 text-orange-700`}>
          <AlarmClock className="h-4 w-4 mr-0.5 text-orange-500" />
          <span className="font-bold">{days} Days</span>
          <span className="ml-1 text-xs opacity-70">(expiring soon)</span>
        </Badge>
        <div className="text-xs text-muted-foreground italic mt-0.5">
          (Expiry: {dateStr})
        </div>
      </div>
    );

  if (days <= 60)
    return (
      <div>
        <Badge className={`${badgeBase} bg-yellow-100 text-yellow-800`}>
          <AlarmClock className="h-4 w-4 mr-0.5 text-yellow-600" />
          <span className="font-bold">{days} Days</span>
          <span className="ml-1 text-xs opacity-70">(expiring 60d)</span>
        </Badge>
        <div className="text-xs text-muted-foreground italic mt-0.5">
          (Expiry: {dateStr})
        </div>
      </div>
    );

  return (
    <div>
      <Badge className={`${badgeBase} bg-green-100 text-green-700`}>
        <span className="font-bold">OK</span>
      </Badge>
      <div className="text-xs text-muted-foreground italic mt-0.5">
        (Expiry: {dateStr})
      </div>
    </div>
  );
}

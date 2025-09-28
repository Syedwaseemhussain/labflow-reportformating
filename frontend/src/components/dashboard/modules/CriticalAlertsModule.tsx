import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export const CriticalAlertsModule = ({ inventoryData }) => {
  const alerts = inventoryData?.criticalAlertsList || [];

  return (
    <Card className="border-l-4 border-l-red-500">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          Critical Alerts
        </CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length > 0 ? (
          <div className="space-y-3">
            {alerts.slice(0, 3).map((alert, idx) => (
              <div className="flex justify-between items-start" key={idx}>
                <div>
                  <p className="font-medium text-sm">{alert.itemName}</p>
                  <p className="text-xs text-muted-foreground">
                    {alert.severity === "expired"
                      ? `Expired ${Math.abs(alert.daysRemaining)} days ago`
                      : `Expires in ${alert.daysRemaining} days`}
                  </p>
                </div>
                <Badge
                  variant={
                    alert.severity === "expired"
                      ? "destructive"
                      : alert.severity === "critical"
                      ? "destructive"
                      : "secondary"
                  }
                  className="text-xs"
                >
                  {alert.severity.charAt(0).toUpperCase() +
                    alert.severity.slice(1)}
                </Badge>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">No critical alerts</p>
        )}
      </CardContent>
    </Card>
  );
};

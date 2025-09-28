import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const InventoryAlertsModule = ({ inventoryData }) => {
  const alerts = inventoryData?.criticalAlertsList || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Inventory Alerts</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {alerts.length > 0 ? (
          alerts.slice(0, 3).map((alert, idx) => (
            <div key={idx} className="flex justify-between text-sm">
              <span>{alert.itemName}</span>
              <span className="font-medium text-red-500">
                {alert.severity.toUpperCase()}
              </span>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No critical alerts</p>
        )}
      </CardContent>
    </Card>
  );
};

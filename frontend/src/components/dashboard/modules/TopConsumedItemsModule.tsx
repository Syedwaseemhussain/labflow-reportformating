import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";

export const TopConsumedItemsModule = ({ inventoryData }) => {
  const items = inventoryData?.topConsumedItems || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-green-600" />
          Top Consumed Items
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length > 0 ? (
          <div className="space-y-3">
            {items.slice(0, 5).map((item, idx) => (
              <div
                className="flex justify-between items-center text-sm"
                key={idx}
              >
                <p className="font-medium">{item.name}</p>
                <p className="text-muted-foreground">{item.qty} units</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">No data available</p>
        )}
      </CardContent>
    </Card>
  );
};

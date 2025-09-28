// modules/QuickLinksModule.tsx
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export const QuickLinksModule = () => (
  <Card>
    <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
    <CardContent>
      <button className="btn">Register Patient</button>
      <button className="btn">Assign Test</button>
    </CardContent>
  </Card>
);

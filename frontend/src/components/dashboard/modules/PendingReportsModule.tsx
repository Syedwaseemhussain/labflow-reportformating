// modules/PendingReportsModule.tsx
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export const PendingReportsModule = ({ data }) => (
  <Card>
    <CardHeader><CardTitle>Pending Reports</CardTitle></CardHeader>
    <CardContent>{data.pendingReports} not signed yet</CardContent>
  </Card>
);

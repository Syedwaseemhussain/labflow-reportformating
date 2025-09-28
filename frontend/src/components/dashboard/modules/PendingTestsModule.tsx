// modules/PendingTestsModule.tsx
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export const PendingTestsModule = ({ data }) => (
  <Card>
    <CardHeader><CardTitle>Pending Tests</CardTitle></CardHeader>
    <CardContent>{data.pendingTests} waiting</CardContent>
  </Card>
);

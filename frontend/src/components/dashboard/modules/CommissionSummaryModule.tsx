// modules/CommissionSummaryModule.tsx
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export const CommissionSummaryModule = ({ data }) => (
  <Card>
    <CardHeader><CardTitle>Commission Summary</CardTitle></CardHeader>
    <CardContent>{data.totalCommission} earned</CardContent>
  </Card>
);

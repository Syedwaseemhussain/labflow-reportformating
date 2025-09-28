// modules/ReferralsModule.tsx
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export const ReferralsModule = ({ data }) => (
  <Card>
    <CardHeader><CardTitle>My Referrals</CardTitle></CardHeader>
    <CardContent>{data.referralsCount} patients referred</CardContent>
  </Card>
);

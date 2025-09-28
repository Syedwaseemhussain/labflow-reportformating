// modules/TodayRegistrationsModule.tsx
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export const TodayRegistrationsModule = ({ data }) => (
  <Card>
    <CardHeader><CardTitle>Today’s Registrations</CardTitle></CardHeader>
    <CardContent>{data.todayRegistrations} patients registered</CardContent>
  </Card>
);

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const StaffOverviewModule = ({ data }) => (
  <Card>
    <CardHeader>
      <CardTitle>Staff Overview</CardTitle>
    </CardHeader>
    <CardContent className="space-y-2">
      <div className="flex justify-between">
        <span>Technicians</span>
        <span className="font-medium">{data.staff?.technicians || 0}</span>
      </div>
      <div className="flex justify-between">
        <span>Receptionists</span>
        <span className="font-medium">{data.staff?.receptionists || 0}</span>
      </div>
      <div className="flex justify-between">
        <span>Managers</span>
        <span className="font-medium">{data.staff?.managers || 0}</span>
      </div>
    </CardContent>
  </Card>
);

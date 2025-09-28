import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const ReportsOverviewModule = ({ data }) => (
  <Card>
    <CardHeader>
      <CardTitle>Reports Overview</CardTitle>
    </CardHeader>
    <CardContent className="space-y-2">
      <div className="flex justify-between">
        <span>Approved</span>
        <span className="font-medium text-green-600">
          {data.reports?.approved || 0}
        </span>
      </div>
      <div className="flex justify-between">
        <span>Pending</span>
        <span className="font-medium text-yellow-600">
          {data.reports?.pending || 0}
        </span>
      </div>
      <div className="flex justify-between">
        <span>Rejected</span>
        <span className="font-medium text-red-600">
          {data.reports?.rejected || 0}
        </span>
      </div>
    </CardContent>
  </Card>
);

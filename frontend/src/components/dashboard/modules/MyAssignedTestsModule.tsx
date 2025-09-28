import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const MyAssignedTestsModule = ({ data }) => (
  <Card>
    <CardHeader>
      <CardTitle>My Assigned Tests</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-lg font-bold">{data.myAssignedTests || 0}</p>
      <p className="text-sm text-muted-foreground">Tests assigned to you</p>
    </CardContent>
  </Card>
);

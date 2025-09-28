import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const TodaySamplesModule = ({ data }) => (
  <Card>
    <CardHeader>
      <CardTitle>Today’s Samples</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-lg font-bold">{data.todaySamples || 0}</p>
      <p className="text-sm text-muted-foreground">Samples collected today</p>
    </CardContent>
  </Card>
);

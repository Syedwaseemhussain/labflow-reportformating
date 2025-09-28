import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const AttachmentsModule = ({ data }) => (
  <Card>
    <CardHeader>
      <CardTitle>Report Attachments</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-lg font-bold">{data.attachments || 0}</p>
      <p className="text-sm text-muted-foreground">Files attached with reports</p>
    </CardContent>
  </Card>
);

// modules/UnpaidInvoicesModule.tsx
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export const UnpaidInvoicesModule = ({ data }) => (
  <Card>
    <CardHeader><CardTitle>Unpaid Invoices</CardTitle></CardHeader>
    <CardContent>{data.unpaidInvoices} invoices pending</CardContent>
  </Card>
);

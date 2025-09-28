import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const PaymentHistoryModule = ({ data }) => {
  const history = data.paymentHistory || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment History</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {history.length > 0 ? (
          history.slice(0, 5).map((p, idx) => (
            <div key={idx} className="flex justify-between text-sm">
              <span>{p.date}</span>
              <span className="font-medium">{p.amount}</span>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No payments recorded</p>
        )}
      </CardContent>
    </Card>
  );
};

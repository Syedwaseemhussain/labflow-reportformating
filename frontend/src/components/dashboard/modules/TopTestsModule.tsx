import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const TopTestsModule = ({ data, formatCurrency }) => {
  const tests = data?.departmentStats || [];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Top Tests</CardTitle>
        <CardDescription>By test name</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {tests.slice(0, 5).map((test, idx) => (   // ✅ Top 5 condition
            <div
              key={idx}
              className="flex justify-between items-center"
            >
              <div>
                <p className="font-medium">{test.testName}</p>
                <p className="text-sm text-muted-foreground">
                  {test.count} tests
                </p>
              </div>
              <p className="font-medium">{formatCurrency(test.revenue)}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

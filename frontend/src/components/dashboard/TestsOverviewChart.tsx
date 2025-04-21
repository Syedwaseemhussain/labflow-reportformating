import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Sample data
const weeklyData = [
  { name: "Mon", completed: 40, pending: 24 },
  { name: "Tue", completed: 30, pending: 13 },
  { name: "Wed", completed: 20, pending: 8 },
  { name: "Thu", completed: 27, pending: 12 },
  { name: "Fri", completed: 18, pending: 6 },
  { name: "Sat", completed: 23, pending: 10 },
  { name: "Sun", completed: 34, pending: 18 },
];

const monthlyData = [
  { name: "Week 1", completed: 120, pending: 65 },
  { name: "Week 2", completed: 98, pending: 45 },
  { name: "Week 3", completed: 86, pending: 38 },
  { name: "Week 4", completed: 105, pending: 52 },
];

export function TestsOverviewChart() {
  return (
    <Card className="col-span-2">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Tests Overview</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Comparison of completed vs pending tests
            </CardDescription>
          </div>
          <Tabs defaultValue="weekly">
            <TabsList className="grid w-36 grid-cols-2">
              <TabsTrigger value="weekly">Weekly</TabsTrigger>
              <TabsTrigger value="monthly">Monthly</TabsTrigger>
            </TabsList>
            <TabsContent value="weekly" className="mt-0 pt-0">
              {/* Weekly content is shown by default */}
            </TabsContent>
            <TabsContent value="monthly" className="mt-0 pt-0">
              {/* Monthly content has the same structure but different data */}
            </TabsContent>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={weeklyData}
              margin={{
                top: 20,
                right: 30,
                left: 0,
                bottom: 5,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar
                dataKey="completed"
                name="Completed"
                stackId="a"
                fill="#4A9FEA"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="pending"
                name="Pending"
                stackId="a"
                fill="#F1F0FB"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

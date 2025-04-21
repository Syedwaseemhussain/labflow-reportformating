import { Activity, FileText, AlertTriangle, CheckCircle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/dashboard/StatCard";

export function TechnicianDashboard() {
  return (
    <div className="animate-fade-in">
      <h1 className="font-bold text-3xl mb-6">Technician Dashboard</h1>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-6">
        <StatCard
          title="Assigned Tests Today"
          value={18}
          description="6 waiting for processing"
          trend={{ value: 3, isPositive: false }}
          icon={Activity}
        />
        <StatCard
          title="Completed Tests"
          value={12}
          description="Today's progress"
          trend={{ value: 4, isPositive: true }}
          icon={CheckCircle}
          iconColor="text-green-500"
        />
        <StatCard
          title="Critical Results"
          value={2}
          description="Require immediate attention"
          trend={{ value: 1, isPositive: false }}
          icon={AlertTriangle}
          iconColor="text-red-500"
        />
      </div>

      <Card className="mb-6">
        <CardHeader className="pb-2">
          <CardTitle>Tests Awaiting Processing</CardTitle>
          <CardDescription>Samples that need to be analyzed</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="p-3 border rounded-md grid grid-cols-12 gap-2 items-center">
              <div className="col-span-3">
                <p className="font-medium">Blood Glucose</p>
                <p className="text-sm text-muted-foreground">Patient: John Doe</p>
              </div>
              <div className="col-span-3">
                <p className="text-sm">Sample ID: BG-2023-1043</p>
                <p className="text-sm text-muted-foreground">Received: 9:15 AM</p>
              </div>
              <div className="col-span-2">
                <Badge className="bg-yellow-500">Pending</Badge>
              </div>
              <div className="col-span-4 text-right">
                <Button size="sm" className="mr-2">
                  Start Processing
                </Button>
              </div>
            </div>
            <div className="p-3 border rounded-md grid grid-cols-12 gap-2 items-center">
              <div className="col-span-3">
                <p className="font-medium">Complete Blood Count</p>
                <p className="text-sm text-muted-foreground">Patient: Sarah Williams</p>
              </div>
              <div className="col-span-3">
                <p className="text-sm">Sample ID: CBC-2023-1044</p>
                <p className="text-sm text-muted-foreground">Received: 9:30 AM</p>
              </div>
              <div className="col-span-2">
                <Badge className="bg-blue-500">In Progress</Badge>
              </div>
              <div className="col-span-4 text-right">
                <Button size="sm" className="mr-2" variant="outline">
                  View Details
                </Button>
                <Button size="sm">Complete</Button>
              </div>
            </div>
            <div className="p-3 border rounded-md grid grid-cols-12 gap-2 items-center bg-red-50">
              <div className="col-span-3">
                <p className="font-medium">Creatinine Test</p>
                <p className="text-sm text-muted-foreground">Patient: Robert Johnson</p>
              </div>
              <div className="col-span-3">
                <p className="text-sm">Sample ID: CR-2023-1045</p>
                <p className="text-sm text-muted-foreground">Received: 9:45 AM</p>
              </div>
              <div className="col-span-2">
                <Badge className="bg-red-500">Critical</Badge>
              </div>
              <div className="col-span-4 text-right">
                <Button size="sm" className="mr-2" variant="outline">
                  View Details
                </Button>
                <Button size="sm" variant="destructive">
                  Mark Critical
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle>Recently Completed Tests</CardTitle>
          <CardDescription>Tests you've analyzed and completed today</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="p-3 border rounded-md grid grid-cols-12 gap-2 items-center">
              <div className="col-span-3">
                <p className="font-medium">Liver Function Test</p>
                <p className="text-sm text-muted-foreground">Patient: Emily Davis</p>
              </div>
              <div className="col-span-3">
                <p className="text-sm">Sample ID: LFT-2023-1040</p>
                <p className="text-sm text-muted-foreground">Completed: 8:30 AM</p>
              </div>
              <div className="col-span-2">
                <Badge className="bg-green-500">Completed</Badge>
              </div>
              <div className="col-span-4 text-right">
                <Button size="sm" variant="outline">
                  View Results
                </Button>
              </div>
            </div>
            <div className="p-3 border rounded-md grid grid-cols-12 gap-2 items-center">
              <div className="col-span-3">
                <p className="font-medium">Hemoglobin A1c</p>
                <p className="text-sm text-muted-foreground">Patient: Michael Brown</p>
              </div>
              <div className="col-span-3">
                <p className="text-sm">Sample ID: HA1C-2023-1041</p>
                <p className="text-sm text-muted-foreground">Completed: 8:45 AM</p>
              </div>
              <div className="col-span-2">
                <Badge className="bg-green-500">Completed</Badge>
              </div>
              <div className="col-span-4 text-right">
                <Button size="sm" variant="outline">
                  View Results
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

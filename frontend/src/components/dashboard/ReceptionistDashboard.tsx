import { Activity, Users, CalendarClock, FileText } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/StatCard";

export function ReceptionistDashboard() {
  return (
    <div className="animate-fade-in">
      <h1 className="font-bold text-3xl mb-6">Receptionist Dashboard</h1>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-6">
        <StatCard
          title="Appointments Today"
          value={15}
          description="3 pending check-ins"
          trend={{ value: 5, isPositive: true }}
          icon={CalendarClock}
        />
        <StatCard
          title="Patients Today"
          value={12}
          description="2 new registrations"
          trend={{ value: 2, isPositive: true }}
          icon={Users}
          iconColor="text-lab-green"
        />
        <StatCard
          title="Test Results Ready"
          value={8}
          description="Ready for collection"
          trend={{ value: 3, isPositive: true }}
          icon={FileText}
          iconColor="text-lab-teal"
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2 mb-6">
        <Card>
          <CardHeader>
            <CardTitle>Today's Appointments</CardTitle>
            <CardDescription>Upcoming patient visits</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-3 border rounded-md flex justify-between">
                <div>
                  <p className="font-medium">John Doe</p>
                  <p className="text-sm text-muted-foreground">Blood Test, Urine Test</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">9:30 AM</p>
                  <p className="text-sm text-green-600">Checked In</p>
                </div>
              </div>
              <div className="p-3 border rounded-md flex justify-between">
                <div>
                  <p className="font-medium">Jane Smith</p>
                  <p className="text-sm text-muted-foreground">COVID-19 Test</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">10:15 AM</p>
                  <p className="text-sm text-yellow-600">Waiting</p>
                </div>
              </div>
              <div className="p-3 border rounded-md flex justify-between">
                <div>
                  <p className="font-medium">Robert Johnson</p>
                  <p className="text-sm text-muted-foreground">Lipid Profile</p>
                </div>
                <div className="text-right">
                  <p className="font-medium">11:00 AM</p>
                  <p className="text-sm text-gray-600">Upcoming</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Reports Ready for Collection</CardTitle>
            <CardDescription>Patient test results ready to be handed over</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="p-3 border rounded-md flex justify-between">
                <div>
                  <p className="font-medium">Sarah Williams</p>
                  <p className="text-sm text-muted-foreground">CBC, Liver Function</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-green-600">Complete</p>
                  <p className="text-xs text-muted-foreground">Today</p>
                </div>
              </div>
              <div className="p-3 border rounded-md flex justify-between">
                <div>
                  <p className="font-medium">Michael Brown</p>
                  <p className="text-sm text-muted-foreground">Thyroid Panel</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-green-600">Complete</p>
                  <p className="text-xs text-muted-foreground">Yesterday</p>
                </div>
              </div>
              <div className="p-3 border rounded-md flex justify-between">
                <div>
                  <p className="font-medium">Emily Davis</p>
                  <p className="text-sm text-muted-foreground">Glucose Test</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-green-600">Complete</p>
                  <p className="text-xs text-muted-foreground">Yesterday</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

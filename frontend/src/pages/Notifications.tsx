import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCircle } from "lucide-react";

export default function Notifications() {
  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <h1 className="font-bold text-3xl">Notifications</h1>

        <Button variant="outline">
          <CheckCircle className="mr-2 h-4 w-4" />
          Mark All as Read
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Alert Center</CardTitle>
              <CardDescription>System notifications and alerts.</CardDescription>
            </div>
            <Badge variant="outline">3 unread</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-3 p-3 rounded-md bg-lab-lightBlue bg-opacity-50 border">
              <div className="p-2 bg-lab-blue rounded-full">
                <Bell className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="font-medium">New test results available</p>
                <p className="text-sm text-muted-foreground">Patient: John Doe - 15 minutes ago</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-md border">
              <div className="p-2 bg-muted rounded-full">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium">Test sample arriving</p>
                <p className="text-sm text-muted-foreground">Scheduled for 2:30 PM today</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-md bg-lab-lightBlue bg-opacity-50 border">
              <div className="p-2 bg-lab-blue rounded-full">
                <Bell className="h-4 w-4 text-white" />
              </div>
              <div>
                <p className="font-medium">Report pending approval</p>
                <p className="text-sm text-muted-foreground">
                  For patient: Sarah Smith - 1 hour ago
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-md border">
              <div className="p-2 bg-muted rounded-full">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium">Low inventory alert</p>
                <p className="text-sm text-muted-foreground">
                  Blood test tubes running low - 3 hours ago
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

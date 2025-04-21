import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Clock, ExternalLink } from "lucide-react";

const recentTests = [
  {
    id: "TS-1234",
    patientName: "John Doe",
    patientId: "P-5678",
    testName: "Blood Glucose",
    status: "completed",
    time: "Today, 10:30 AM",
    priority: "normal",
  },
  {
    id: "TS-1235",
    patientName: "Sarah Johnson",
    patientId: "P-5679",
    testName: "Complete Blood Count",
    status: "pending",
    time: "Today, 11:45 AM",
    priority: "high",
  },
  {
    id: "TS-1236",
    patientName: "Michael Smith",
    patientId: "P-5680",
    testName: "Liver Function",
    status: "in-progress",
    time: "Today, 9:15 AM",
    priority: "normal",
  },
  {
    id: "TS-1237",
    patientName: "Emily Wilson",
    patientId: "P-5681",
    testName: "Urinalysis",
    status: "pending",
    time: "Today, 2:30 PM",
    priority: "low",
  },
];

const getStatusColor = (status: string) => {
  switch (status) {
    case "completed":
      return "bg-green-100 text-green-800 border-green-200";
    case "pending":
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "in-progress":
      return "bg-blue-100 text-blue-800 border-blue-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "high":
      return "bg-red-100 text-red-800 border-red-200";
    case "normal":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "low":
      return "bg-green-100 text-green-800 border-green-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

export function RecentTests() {
  return (
    <Card className="col-span-3">
      <CardHeader>
        <CardTitle>Recent Tests</CardTitle>
        <CardDescription>Latest test samples received today</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recentTests.map((test) => (
            <div
              key={test.id}
              className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
            >
              <div className="flex items-center gap-4">
                <Avatar>
                  <AvatarFallback>
                    {test.patientName
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                  <AvatarImage src={`/placeholder.svg`} />
                </Avatar>
                <div>
                  <div className="font-medium">{test.patientName}</div>
                  <div className="text-sm text-muted-foreground flex items-center gap-1">
                    <span>Test: {test.testName}</span>
                    <span className="text-xs">•</span>
                    <span>ID: {test.id}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{test.time}</span>
                </div>
                <Badge variant="outline" className={getPriorityColor(test.priority)}>
                  {test.priority}
                </Badge>
                <Badge variant="outline" className={getStatusColor(test.status)}>
                  {test.status}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter>
        <Button variant="ghost" className="w-full" size="sm">
          View All Tests
          <ExternalLink className="ml-2 h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}

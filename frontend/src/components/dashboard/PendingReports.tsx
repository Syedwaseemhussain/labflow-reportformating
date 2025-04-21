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
import { AlertCircle, CheckCircle, Download, FileText } from "lucide-react";

const pendingReports = [
  {
    id: "RP-4321",
    patientName: "Alice Brown",
    testName: "Liver Function Test",
    dueDate: "Today",
    isUrgent: true,
  },
  {
    id: "RP-4322",
    patientName: "Bob Williams",
    testName: "Thyroid Profile",
    dueDate: "Tomorrow",
    isUrgent: false,
  },
  {
    id: "RP-4323",
    patientName: "Carol Davis",
    testName: "Blood Glucose",
    dueDate: "Today",
    isUrgent: true,
  },
  {
    id: "RP-4324",
    patientName: "Dave Miller",
    testName: "Lipid Profile",
    dueDate: "In 2 days",
    isUrgent: false,
  },
];

export function PendingReports() {
  return (
    <Card className="col-span-3">
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Pending Reports</CardTitle>
            <CardDescription>Reports awaiting completion</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">
              <AlertCircle className="mr-1 h-3 w-3" />
              Urgent: 2
            </Badge>
            <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
              <CheckCircle className="mr-1 h-3 w-3" />
              Completed Today: 7
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {pendingReports.map((report) => (
            <div
              key={report.id}
              className="flex items-center justify-between border p-3 rounded-md"
            >
              <div className="flex items-center gap-3">
                <div className="bg-lab-lightBlue p-2 rounded">
                  <FileText className="h-5 w-5 text-lab-blue" />
                </div>
                <div>
                  <div className="font-medium flex items-center">
                    {report.patientName}
                    {report.isUrgent && (
                      <Badge className="ml-2 bg-red-100 text-red-800 border-red-200">Urgent</Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {report.testName} - {report.id}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-sm text-muted-foreground">
                  Due: <span className="font-medium">{report.dueDate}</span>
                </div>
                <Button size="sm" variant="outline">
                  <Download className="h-4 w-4 mr-1" />
                  Generate
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
      <CardFooter>
        <Button variant="ghost" className="w-full" size="sm">
          View All Reports
        </Button>
      </CardFooter>
    </Card>
  );
}

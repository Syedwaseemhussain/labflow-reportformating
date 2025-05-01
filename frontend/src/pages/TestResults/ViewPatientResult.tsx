import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, Share2, FileText } from "lucide-react";
import { useParams } from "react-router-dom";

export default function ViewPatientResult() {
  const { id } = useParams();

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Eye className="h-6 w-6 text-primary" />
            View Patient Test Result
          </h1>
          <p className="text-muted-foreground">Test ID: {id}</p>
        </div>

        <div className="flex gap-3">
          <Button variant="outline">
            <Share2 className="mr-2 h-4 w-4" />
            Share Results
          </Button>
          <Button>
            <FileText className="mr-2 h-4 w-4" />
            Generate Report
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Test Results</CardTitle>
          <CardDescription>
            View and analyze the complete test results for this patient
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-muted-foreground">
              This interface will display:
            </p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>Test parameters and values</li>
              <li>Reference ranges</li>
              <li>Result interpretation</li>
              <li>Historical test comparisons</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

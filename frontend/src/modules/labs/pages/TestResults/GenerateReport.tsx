import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Printer, Download } from "lucide-react";
import { ReportForm, ReportFormData } from "@labs/components/reports/ReportForm";
import { useToast } from "@/components/ui/use-toast";

export default function GenerateReport() {
  const { id } = useParams();
  const { toast } = useToast();

    const handleGenerateReport = (data: ReportFormData) => {
      // Here you would typically send this data to your backend
      console.log("Generating report with data:", data);

      toast({
        title: "Report Generated",
        description: "The report has been generated successfully.",
      });
    };

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            Generate Report
          </h1>
          <p className="text-muted-foreground">Test ID: {id}</p>
        </div>


      </div>
      <Card>
        <CardHeader>
          <CardTitle>Report Generation</CardTitle>
          <CardDescription>
            Fill in the details below to generate a comprehensive test report
          </CardDescription>
        </CardHeader>
        <CardContent>
         <ReportForm testId={id || ""} onSubmit={handleGenerateReport} />
        </CardContent>
      </Card>
    </div>
  );
}
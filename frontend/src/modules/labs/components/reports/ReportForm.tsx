import React from 'react';
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Printer, Download, FileText } from "lucide-react";

interface ReportFormProps {
  testId: string;
  onSubmit: (data: ReportFormData) => void;
}

export interface ReportFormData {
  patientName: string;
  doctorName: string;
  testDate: string;
  testType: string;
  comments: string;
}

export function ReportForm({ testId, onSubmit }: ReportFormProps) {
  const [formData, setFormData] = React.useState<ReportFormData>({
    patientName: "",
    doctorName: "",
    testDate: new Date().toISOString().split('T')[0],
    testType: "",
    comments: ""
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <Label htmlFor="patientName">Patient Name</Label>
          <Input
            id="patientName"
            name="patientName"
            value={formData.patientName}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="doctorName">Doctor Name</Label>
          <Input
            id="doctorName"
            name="doctorName"
            value={formData.doctorName}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="testDate">Test Date</Label>
          <Input
            id="testDate"
            name="testDate"
            type="date"
            value={formData.testDate}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="testType">Test Type</Label>
          <Input
            id="testType"
            name="testType"
            value={formData.testType}
            onChange={handleInputChange}
            required
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="comments">Additional Comments</Label>
        <textarea
          id="comments"
          name="comments"
          value={formData.comments}
          onChange={handleInputChange}
          className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          placeholder="Enter any additional comments or observations..."
        />
      </div>

      <div className="flex justify-end space-x-4">
        <Button variant="outline" type="button">
          <Printer className="mr-2 h-4 w-4" />
          Print Preview
        </Button>
        <Button type="submit">
          <Download className="mr-2 h-4 w-4" />
          Generate Report
        </Button>
      </div>
    </form>
  );
}
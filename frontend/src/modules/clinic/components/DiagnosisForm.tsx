import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DiagnosisFormProps {
  data: string;
  onChange: (data: string) => void;
}

export function DiagnosisForm({ data, onChange }: DiagnosisFormProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Diagnosis & Assessment</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="diagnosis">Primary Diagnosis</Label>
          <Textarea
            id="diagnosis"
            placeholder="Enter the primary diagnosis, differential diagnoses, and clinical assessment..."
            className="min-h-[150px]"
            value={data}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>

        <div className="text-sm text-gray-600">
          <p className="font-medium mb-2">Guidelines for diagnosis:</p>
          <ul className="space-y-1 text-sm">
            <li>• Primary diagnosis (most likely condition)</li>
            <li>• Differential diagnoses (other possible conditions)</li>
            <li>• Clinical findings and examination results</li>
            <li>• Recommended investigations if needed</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
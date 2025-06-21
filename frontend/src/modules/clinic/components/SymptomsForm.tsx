import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SymptomsFormProps {
  data: string;
  onChange: (data: string) => void;
}

export function SymptomsForm({ data, onChange }: SymptomsFormProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Chief Complaints & Symptoms</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="symptoms">Patient's Complaints and Symptoms</Label>
          <Textarea
            id="symptoms"
            placeholder="Describe the patient's main complaints, symptoms, and history of present illness..."
            className="min-h-[200px]"
            value={data}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>

        <div className="text-sm text-gray-600">
          <p className="font-medium mb-2">Common symptoms to consider:</p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
            <span>• Fever</span>
            <span>• Headache</span>
            <span>• Cough</span>
            <span>• Chest pain</span>
            <span>• Abdominal pain</span>
            <span>• Nausea</span>
            <span>• Fatigue</span>
            <span>• Dizziness</span>
            <span>• Joint pain</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

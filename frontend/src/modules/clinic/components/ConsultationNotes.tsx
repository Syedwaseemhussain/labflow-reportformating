import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ConsultationNotesProps {
  data: string;
  onChange: (data: string) => void;
}

export function ConsultationNotes({ data, onChange }: ConsultationNotesProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Doctor's Notes & Follow-up</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="notes">Additional Notes & Follow-up Instructions</Label>
          <Textarea
            id="notes"
            placeholder="Enter any additional notes, follow-up instructions, lifestyle recommendations, or other important information for the patient..."
            className="min-h-[200px]"
            value={data}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>

        <div className="text-sm text-gray-600">
          <p className="font-medium mb-2">Consider including:</p>
          <ul className="space-y-1 text-sm">
            <li>• Follow-up appointment schedule</li>
            <li>• Lifestyle modifications</li>
            <li>• Warning signs to watch for</li>
            <li>• When to return for emergency care</li>
            <li>• Diet and exercise recommendations</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
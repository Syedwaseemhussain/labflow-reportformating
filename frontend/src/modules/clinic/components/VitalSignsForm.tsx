import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface VitalSignsData {
  bloodPressure?: string;
  pulse?: string;
  temperature?: string;
  weight?: string;
  height?: string;
  respiratoryRate?: string;
  oxygenSaturation?: string;
}

interface VitalSignsFormProps {
  data: VitalSignsData;
  onChange: (data: VitalSignsData) => void;
}

export function VitalSignsForm({ data, onChange }: VitalSignsFormProps) {
  const handleChange = (field: keyof VitalSignsData, value: string) => {
    onChange({ ...data, [field]: value });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Vital Signs</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="bloodPressure">Blood Pressure</Label>
            <Input
              id="bloodPressure"
              placeholder="120/80 mmHg"
              value={data.bloodPressure || ""}
              onChange={(e) => handleChange("bloodPressure", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="pulse">Pulse Rate</Label>
            <Input
              id="pulse"
              placeholder="72 bpm"
              value={data.pulse || ""}
              onChange={(e) => handleChange("pulse", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="temperature">Temperature</Label>
            <Input
              id="temperature"
              placeholder="98.6°F"
              value={data.temperature || ""}
              onChange={(e) => handleChange("temperature", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="weight">Weight</Label>
            <Input
              id="weight"
              placeholder="70 kg"
              value={data.weight || ""}
              onChange={(e) => handleChange("weight", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="height">Height</Label>
            <Input
              id="height"
              placeholder="175 cm"
              value={data.height || ""}
              onChange={(e) => handleChange("height", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="respiratoryRate">Respiratory Rate</Label>
            <Input
              id="respiratoryRate"
              placeholder="16 /min"
              value={data.respiratoryRate || ""}
              onChange={(e) => handleChange("respiratoryRate", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="oxygenSaturation">Oxygen Saturation</Label>
            <Input
              id="oxygenSaturation"
              placeholder="98%"
              value={data.oxygenSaturation || ""}
              onChange={(e) => handleChange("oxygenSaturation", e.target.value)}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
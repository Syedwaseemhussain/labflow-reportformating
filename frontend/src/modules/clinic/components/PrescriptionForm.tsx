import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Trash2 } from "lucide-react";

interface Medicine {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string;
}

interface PrescriptionFormProps {
  data: Medicine[];
  onChange: (data: Medicine[]) => void;
}

export function PrescriptionForm({ data, onChange }: PrescriptionFormProps) {
  const [medicines] = useState([
    "Paracetamol 500mg",
    "Ibuprofen 400mg",
    "Amoxicillin 500mg",
    "Cough Syrup",
    "Vitamin D3",
    "Omeprazole 20mg",
    "Cetirizine 10mg",
    "Azithromycin 500mg"
  ]);

  const addMedicine = () => {
    const newMedicine: Medicine = {
      id: Date.now().toString(),
      name: "",
      dosage: "",
      frequency: "",
      duration: "",
      instructions: ""
    };
    onChange([...data, newMedicine]);
  };

  const updateMedicine = (id: string, field: keyof Medicine, value: string) => {
    const updated = data.map(med =>
      med.id === id ? { ...med, [field]: value } : med
    );
    onChange(updated);
  };

  const removeMedicine = (id: string) => {
    onChange(data.filter(med => med.id !== id));
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Prescription</CardTitle>
        <Button onClick={addMedicine} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Medicine
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {data.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No medicines added yet. Click "Add Medicine" to start.</p>
        ) : (
          data.map((medicine, index) => (
            <div key={medicine.id} className="border rounded-lg p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="font-medium">Medicine {index + 1}</h4>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => removeMedicine(medicine.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Medicine Name</Label>
                  <Select
                    value={medicine.name}
                    onValueChange={(value) => updateMedicine(medicine.id, "name", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select medicine" />
                    </SelectTrigger>
                    <SelectContent>
                      {medicines.map((med) => (
                        <SelectItem key={med} value={med}>{med}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Dosage</Label>
                  <Input
                    placeholder="e.g., 1 tablet"
                    value={medicine.dosage}
                    onChange={(e) => updateMedicine(medicine.id, "dosage", e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select
                    value={medicine.frequency}
                    onValueChange={(value) => updateMedicine(medicine.id, "frequency", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="once-daily">Once daily</SelectItem>
                      <SelectItem value="twice-daily">Twice daily</SelectItem>
                      <SelectItem value="thrice-daily">Thrice daily</SelectItem>
                      <SelectItem value="four-times">Four times daily</SelectItem>
                      <SelectItem value="as-needed">As needed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Duration</Label>
                  <Input
                    placeholder="e.g., 7 days"
                    value={medicine.duration}
                    onChange={(e) => updateMedicine(medicine.id, "duration", e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Special Instructions</Label>
                <Input
                  placeholder="e.g., Take after meals"
                  value={medicine.instructions}
                  onChange={(e) => updateMedicine(medicine.id, "instructions", e.target.value)}
                />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InventoryItemSelector } from "./InventoryItemSelector";
import { Plus, Trash2, TestTube, ArrowLeft, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { calculateAge, cn } from "@/lib/utils";
import { useLabFormat } from "@/hooks/useLabFormat";
import { useAuth } from "@/contexts/AuthContext";

interface CollectedItem {
  inventoryId: string;
  name: string;
  quantityUsed: number;
  unit: string;
}

interface SampleCollectionFormProps {
  patient: {
    id: string;
    name: string;
    age: number;
    gender: string;
    contact: string;
    testOrdered: string;
    orderDate: string;
    status: string;
  };
  actionType: "collect" | "collected";
  onClose: () => void;
}

export function SampleCollectionForm({ patient, actionType, onClose }: SampleCollectionFormProps) {
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
   const { user } = useAuth();
  const { formatDate, formatTime, formatCurrency } = useLabFormat();
  const [formData, setFormData] = useState({
    collectionDate: new Date().toISOString().split('T')[0],
    collectionTime: new Date().toTimeString().slice(0, 5),
    collectedBy: user?.name || "",
    sampleType: "",
    notes: "",
    items: [] as CollectedItem[]
  });

  const addInventoryItem = (item: any, quantity: number) => {
    const newItem: CollectedItem = {
      inventoryId: item.id,
      name: item.name,
      quantityUsed: quantity,
      unit: item.unit
    };

    setFormData(prev => ({
      ...prev,
      items: [...prev.items, newItem]
    }));
    setIsInventoryOpen(false);
  };

  const removeItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = () => {
    console.log("Sample Collection Data:", {
      patient,
      actionType,
      ...formData
    });
    alert(`Sample ${actionType === "collect" ? "collection" : "record"} saved successfully!`);
    onClose();
  };

  const updateFormField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">

              {actionType === "collect" ? "Collect Sample" : "Sample Collection Record"}
            </CardTitle>
            <Button variant="outline" onClick={onClose} className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to List
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Patient Information Display */}
          <div className="bg-muted/50 p-4 rounded-lg">
            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-center gap-5 flex-wrap">
                {/* User Icon */}
                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                  <User className="h-5 w-5 text-primary" />
                </div>

                {/* Name & Patient ID */}
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-lg">{patient.name}</h3>
                  <Badge variant="outline" className="font-mono">{patient.patientId}</Badge>
                </div>

                {/* Age */}
                <div className="text-sm text-muted-foreground">
                  {calculateAge(patient.dateOfBirth)}
                </div>

                {/* Gender */}
                <div className="text-sm text-muted-foreground">
                  {patient.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : "-"}
                </div>

                {/* Contact */}
                <div className="text-sm text-muted-foreground">
                  {patient.contact}
                </div>

                {/* Test Ordered */}
                <div className="flex items-center gap-1 text-sm">
                  <span className="text-primary font-medium">{patient.testOrdered}</span>
                  <span className="text-muted-foreground">|</span>
                  <span className="text-muted-foreground">Ordered: {formatDate(patient.orderDate)}</span>
                </div>
              </div>
            </div>


          </div>

          {/* Collection Details */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="collectionDate">Collection Date</Label>
              <Input
                id="collectionDate"
                type="date"
                value={formData.collectionDate}
                onChange={(e) => updateFormField("collectionDate", e.target.value)}
              />
              <div className="text-xs text-muted-foreground">
                {formatDate(formData.collectionDate)}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="collectionTime">Collection Time</Label>
              <Input
                id="collectionTime"
                type="time"
                value={formData.collectionTime}
                onChange={(e) => updateFormField("collectionTime", e.target.value)}
              />
              <div className="text-xs text-muted-foreground">
                {formatTime(`${formData.collectionDate}T${formData.collectionTime}`)}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="collectedBy">Collected By</Label>
              <Input
                id="collectedBy"
                value={formData.collectedBy}
                onChange={(e) => updateFormField("collectedBy", e.target.value)}
                placeholder="Staff name"
              />
            </div>
          </div>

          {/* Sample Type */}
          <div className="space-y-2">
            <Label htmlFor="sampleType">Sample Type</Label>
            <Select value={formData.sampleType} onValueChange={(value) => updateFormField("sampleType", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select sample type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="blood">Blood</SelectItem>
                <SelectItem value="urine">Urine</SelectItem>
                <SelectItem value="stool">Stool</SelectItem>
                <SelectItem value="saliva">Saliva</SelectItem>
                <SelectItem value="tissue">Tissue</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Items Used */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Items Used from Inventory</Label>
              <Button
                type="button"
                onClick={() => setIsInventoryOpen(true)}
                size="sm"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            </div>

            {formData.items.length > 0 ? (
              <div className="space-y-2">
                {formData.items.map((item, index) => (
                  <div key={index} className="flex items-center justify-between bg-muted p-3 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">{item.inventoryId}</Badge>
                      <span className="font-medium">{item.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {item.quantityUsed} {item.unit}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => removeItem(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No items added yet. Click "Add Item" to select from inventory.
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => updateFormField("notes", e.target.value)}
              placeholder="Additional notes about the sample collection..."
              rows={4}
            />
          </div>

          {/* Submit Button */}
          <div className="flex gap-3">
            <Button
              onClick={handleSubmit}
              className="flex-1"
              disabled={!formData.collectedBy || !formData.sampleType}
            >
              {actionType === "collect" ? "Record Sample Collection" : "Update Collection Record"}
            </Button>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>

      <InventoryItemSelector
        isOpen={isInventoryOpen}
        onClose={() => setIsInventoryOpen(false)}
        onSelectItem={addInventoryItem}
      />
    </div>
  );
}
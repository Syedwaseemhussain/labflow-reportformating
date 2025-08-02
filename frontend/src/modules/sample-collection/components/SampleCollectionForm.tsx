import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InventoryItemSelector } from "./InventoryItemSelector";
import { Plus, Trash2, ArrowLeft, User, Pencil } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useLabFormat } from "@/hooks/useLabFormat";
import { useAuth } from "@/contexts/AuthContext";
import { fetchSampleAndPPEStock, createSampleCollection } from "@sample-collection/api/sampleCollectionApi";
import { useToast } from "@/components/ui/use-toast";

interface CollectedItem {
  inventoryId: string;
  name: string;
  batchId?: string;
  batchNo: string;
  quantityUsed: number;
  unit: string;
  required?: number;
  batches?: Array<{ batchId: string; batchNo: string; available: number; expiry?: string }>;
}

interface SampleCollectionFormProps {
  patient: {
    id: string;
    name: string;
    gender: string;
    testOrdered: string;
    orderDate: string;
    sampleStatus: string;
    patientId?: string;
  };
  multipleOrders?: { testId: string; testName: string; orderDate?: string }[];
  inventoryItems?: any[];
  actionType: "collect" | "collected";
  onClose: () => void;
}

export function SampleCollectionForm({
  patient,
  inventoryItems = [],
  multipleOrders,
  actionType,
  onClose,
}: SampleCollectionFormProps) {
  const [isInventoryOpen, setIsInventoryOpen] = useState(false);
  const { user, token } = useAuth();
  const { formatDate, formatTime } = useLabFormat();
  const [selectedBatchIds, setSelectedBatchIds] = useState<{ [key: string]: string }>({});
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [itemSelector, setItemSelector] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const { toast } = useToast();

  //const labStock = await getLabActiveStock(labId);

  const [formData, setFormData] = useState({
    sampleId: "", // Added missing field
    collectionDate: new Date().toISOString().split("T")[0],
    collectionTime: new Date().toTimeString().slice(0, 5),
    collectedBy: user?.name || "",
    sampleType: "",
    notes: "",
    items: Array.isArray(inventoryItems)
      ? inventoryItems.map((it) => ({
          inventoryId: it.itemId || it._id,
          name: it.name,
          batches: it.batches || [],
          batchId: (it.batches && it.batches[0]?.batchId) || it.batchId || "",
          batchNo: (it.batches && it.batches[0]?.batchNo) || it.batchNo || "",
          quantityUsed: it.required || 1,
          unit: it.unit || "unit",
          required: it.required,
        }))
      : [],
  });

  useEffect(() => {
    if (token) {
      fetchSampleAndPPEStock(token).then(setItemSelector);
    }
  }, [token]);

  const handleAddInventoryItem = (item: any, quantity: number, batch: any) => {
    setFormData(prev => ({
      ...prev,
      items: [
        ...prev.items,
        {
          inventoryId: item.itemId,
          name: item.name,
          unit: item.unit,
          batchId: batch.batchId,
          batchNo: batch.batchNo,
          quantityUsed: quantity,
          required: item.required,
          batches: item.batches
        }
      ]
    }));
  };
    //console.log("inventoryId", item.inventoryId );
  const removeItem = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const handleBatchChange = (inventoryId: string, batchId: string, itemIdx: number, batches: any[]) => {
    setSelectedBatchIds((prev) => ({ ...prev, [inventoryId]: batchId }));
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((it, idx) =>
        idx === itemIdx
          ? {
              ...it,
              batchId,
              batchNo: (batches.find((b) => b.batchId === batchId) || {}).batchNo || "",
            }
          : it
      ),
    }));
  };

  const handleSubmit = async () => {
      //console.log("Selected patient mongoId hai k nai", patient);
    if (!formData.sampleId) {
      toast({
        title: "Error",
        description: "Please enter Sample ID / Sticker Number.",
        variant: "destructive",
      });
      return;
    }

    if (!formData.sampleType) {
      toast({
        title: "Error",
        description: "Please select Sample Type.",
        variant: "destructive",
      });
      return;
    }

    if (formData.items.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one inventory item.",
        variant: "destructive",
      });
      return;
    }

    const mongoId = patient._id || patient.id; // Make sure this is always the MongoId
    if (!mongoId || mongoId.length !== 24) {
        toast({
          title: "Error",
          description: "Patient ID is missing or invalid (must be a MongoDB ObjectId).",
          variant: "destructive",
        });
        return;
    }
    setSubmitting(true);

    const testIds = multipleOrders && multipleOrders.length > 0
        ? multipleOrders.map(test => test.testId).filter(Boolean)
        : patient?.testId
        ? [patient.testId]
        : [];

    try {
      const payload = {
         patient: patient._id || patient.id,
        collectionDate: formData.collectionDate,
        collectionTime: formData.collectionTime,
        sampleType: formData.sampleType,
        sampleNumber: formData.sampleId,
        collectedBy: user?._id,
        notes: formData.notes,
        testIds,
        consumptions: formData.items.map(item => ({
          itemId: item.inventoryId,
          batchId: item.batchId,
          quantity: item.quantityUsed,
          batchNo: item.batchNo,
          unit: item.unit,
          phase: "sample-collection",
            // Assign testId: if only one, use that; if multiple, you may need to extend UI later
          testId: Array.isArray(testIds) && testIds.length === 1
              ? testIds[0]
              : testIds[0] // (or handle per-item assignment)

        })),
      };
          console.log("Payload", payload)

      await createSampleCollection(payload,token);

      toast({
        title: "Success",
        description: "Sample collection recorded successfully!",
        variant: "default",
      });

      onClose();
    } catch (error: any) {
      const msg = error?.response?.data?.message || "";

        if (msg.includes("E11000 duplicate key error") || msg.includes("already assigned")) {
                  toast({
                    title: "Duplicate Test Detected",
                    description: "One or more tests have already been assigned today.",
                    variant: "destructive",
                  });
        } else {
               toast({
                  title: "Test Registration Failed",
                  description: msg,
                  variant: "destructive",
               });
        }
    } finally {
      setSubmitting(false);
    }
  };

  const updateFormField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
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
            <div className="flex items-center gap-5 flex-wrap">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-lg">{patient.name}</h3>
                <Badge variant="outline" className="font-mono">{patient.patientId}</Badge>
              </div>
              <div className="text-sm text-muted-foreground">
                {patient.gender ? patient.gender.charAt(0).toUpperCase() + patient.gender.slice(1) : "-"}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted-foreground font-medium">Tests:</span>
                {multipleOrders && multipleOrders.length > 0
                  ? multipleOrders.slice(0, 5).map((test, idx) => (
                      <span
                        key={idx}
                        className="bg-blue-100 text-blue-700 rounded-xl px-2 py-1 text-xs font-semibold mr-1 mb-1 transition-all duration-200"
                      >
                        {test.testName}
                      </span>
                    ))
                  : (
                      <span
                        className="bg-blue-100 text-blue-700 rounded-xl px-2 py-1 text-xs font-semibold mr-1 mb-1"
                      >
                        {patient.testOrdered}
                      </span>
                    )
                }
                {multipleOrders && multipleOrders.length > 5 && (
                  <span className="text-xs text-blue-400">+{multipleOrders.length - 5} more</span>
                )}
                <span className="text-muted-foreground">|</span>
                <span className="text-muted-foreground">
                  Ordered: {formatDate((multipleOrders && multipleOrders[0]?.orderDate) || patient.orderDate)}
                </span>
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
              <div className="text-xs text-muted-foreground">{formatDate(formData.collectionDate)}</div>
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
                <SelectItem value="blood">🩸 Blood</SelectItem>
                <SelectItem value="urine">💧 Urine</SelectItem>
                <SelectItem value="stool">💩 Stool</SelectItem>
                <SelectItem value="saliva">👅 Saliva</SelectItem>
                <SelectItem value="tissue">🧬 Tissue</SelectItem>
                <SelectItem value="other">❓ Other</SelectItem>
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
                variant="outline"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            </div>

            {formData.items.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between bg-white/80 dark:bg-muted border border-blue-100 dark:border-blue-900 shadow-md rounded-2xl px-6 py-4 my-2 hover:shadow-lg transition"
              >
                <div className="flex items-center gap-4">
                  <div className="bg-blue-50 text-blue-600 rounded-full w-10 h-10 flex items-center justify-center text-xl font-bold shadow-inner">
                    {item.name[0]}
                  </div>
                  <div>
                    <div className="font-semibold text-lg text-gray-900 dark:text-white">{item.name}{item._id}</div>
                    <div className="flex items-center gap-2 text-sm mt-1">
                      <span className="text-muted-foreground">
                        <span className="font-medium text-blue-700 dark:text-blue-300">Batch:</span>{" "}
                        <span className="inline-flex items-center gap-1 font-mono text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-200 border border-blue-200 dark:border-blue-800">
                          {item.batchNo}
                        </span>
                      </span>
                      <span className="mx-1 text-gray-300 dark:text-gray-700">|</span>
                      <span>
                        {editIndex === index ? (
                          <input
                            type="number"
                            min={1}
                            className="w-14 border rounded px-1 text-right"
                            value={item.quantityUsed}
                            onChange={e => {
                              const value = Number(e.target.value);
                              setFormData(prev => ({
                                ...prev,
                                items: prev.items.map((it, idx) =>
                                  idx === index ? { ...it, quantityUsed: value } : it
                                )
                              }));
                            }}
                            autoFocus
                          />
                        ) : (
                          item.quantityUsed
                        )}
                        <span className="text-xs text-muted-foreground ml-1">{item.unit}</span>
                      </span>
                      {item.required && (
                        <span className="ml-2 px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-900 dark:text-blue-200 text-xs font-semibold">
                          Required: {item.required} {item.unit}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  {editIndex === index ? (
                    <>
                      <Button
                        size="sm"
                        onClick={() => setEditIndex(null)}
                        variant="secondary"
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => setEditIndex(null)}
                        variant="outline"
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditIndex(index)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeItem(index)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Sample ID */}
          <div className="space-y-2">
            <Label htmlFor="sampleId">Sample ID / Sticker No.</Label>
            <Input
              id="sampleId"
              value={formData.sampleId}
              onChange={(e) => updateFormField("sampleId", e.target.value)}
              placeholder="Paste or enter sample sticker number"
              required
            />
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
          <div className="flex gap-3 justify-end">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!formData.sampleId || !formData.sampleType || formData.items.length === 0 || submitting}
            >
              {submitting ? "Submitting..." : (actionType === "collect" ? "Record Sample Collection" : "Update Collection Record")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <InventoryItemSelector
        isOpen={isInventoryOpen}
        onClose={() => setIsInventoryOpen(false)}
        onSelectItem={handleAddInventoryItem}
        items={itemSelector}
        usedItems={formData.items.map(i => ({
          inventoryId: i.inventoryId,
          batchId: i.batchId,
        }))}
      />
    </div>
  );
}
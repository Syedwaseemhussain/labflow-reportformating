import React, { useEffect, useState } from "react";
import { Trash, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ReactSortable } from "react-sortablejs"; // ✅ new import

interface Parameter {
  id?: string; // unique id for drag
  name: string;
  unit: string;
  normalRange?: string;
}

interface Props {
  parameters: Parameter[];
  onChange: (updated: Parameter[]) => void;
}

// 🔑 Detect input type for normalRange
function detectInputType(param: Parameter):
  | "numeric"
  | "dropdown"
  | "boolean"
  | "titer"
  | "grading"
  | "text" {
  const range = (param.normalRange || "").toLowerCase();
  const unit = (param.unit || "").toLowerCase();

  if (/^(negative|positive|reactive|non-reactive|equivocal)$/i.test(param.normalRange || "")) {
    return "dropdown";
  }
  if (/^(absent|present|detected|not detected)$/i.test(param.normalRange || "")) {
    return "boolean";
  }
  if (unit.includes("titer") || range.includes("1:")) return "titer";
  if (/\b\d\+/.test(range)) return "grading";
  if (/^\s*[\d.]+\s*-\s*[\d.]+\s*$/.test(range)) return "numeric";
  return "text";
}

const ReferenceRangeEditor: React.FC<Props> = ({ parameters, onChange }) => {
  const [localParams, setLocalParams] = useState<Parameter[]>([]);

  useEffect(() => {
    // ensure each param has unique id
    const withIds = parameters.map((p, i) => ({
      ...p,
      id: p.id || `${Date.now()}-${i}`,
    }));
    setLocalParams(withIds);
  }, [parameters]);

  const updateParam = (index: number, field: keyof Parameter, value: any) => {
    const updated = [...localParams];
    updated[index] = { ...updated[index], [field]: value };
    setLocalParams(updated);
    onChange(updated);
  };

  const addParameter = () => {
    const newParam: Parameter = {
      id: Date.now().toString(),
      name: "",
      unit: "",
      normalRange: "",
    };
    const updated = [...localParams, newParam];
    setLocalParams(updated);
    onChange(updated);
  };

  const deleteParam = (index: number) => {
    const updated = localParams.filter((_, i) => i !== index);
    setLocalParams(updated);
    onChange(updated);
  };

  return (
    <div className="space-y-6">
      <div className="bg-card border rounded-md p-4 shadow-sm">
        <h3 className="text-lg font-medium mb-2">Test Parameters</h3>

        {localParams.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-muted-foreground mb-4">No parameters defined yet.</p>
            <Button variant="outline" onClick={addParameter} className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add First Parameter
            </Button>
          </div>
        ) : (
          <ReactSortable
            list={localParams}
            setList={(newList) => {
              setLocalParams(newList);
              onChange(newList);
            }}
            animation={200}
            handle=".drag-handle"
            className="space-y-6"
          >
            {localParams.map((param, index) => {
              const inputType = detectInputType(param);

              return (

                <div key={param.id} className="w-full border rounded-lg p-6 bg-card shadow-sm">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    {/* Drag handle */}
                    <div className="md:col-span-1 flex items-center">
                      <span className="drag-handle cursor-move text-muted-foreground select-none">
                        ⠿
                      </span>
                    </div>

                    {/* Parameter Name */}
                    <div className="md:col-span-4">
                      <Label className="text-sm font-medium">Parameter Name</Label>
                      <Input
                        value={param.name}
                        onChange={(e) => updateParam(index, "name", e.target.value)}
                        placeholder="Parameter name"
                      />
                    </div>

                    {/* Unit */}
                    <div className="md:col-span-2">
                      <Label className="text-sm font-medium">Unit</Label>
                      <Input
                        value={param.unit}
                        onChange={(e) => updateParam(index, "unit", e.target.value)}
                        placeholder="Unit"
                      />
                    </div>

                    {/* Normal Range */}
                    <div className="md:col-span-4">
                      <Label className="text-sm font-medium">Normal Range</Label>
                      {inputType === "numeric" && (
                        <Input
                          value={param.normalRange || ""}
                          onChange={(e) => updateParam(index, "normalRange", e.target.value)}
                          placeholder="e.g. 70-100"
                        />
                      )}
                      {inputType === "dropdown" && (
                        <select
                          className="border rounded p-2 w-full"
                          value={param.normalRange || ""}
                          onChange={(e) => updateParam(index, "normalRange", e.target.value)}
                        >
                          <option value="">Select</option>
                          <option value="Negative">Negative</option>
                          <option value="Positive">Positive</option>
                          <option value="Reactive">Reactive</option>
                          <option value="Non-reactive">Non-reactive</option>
                          <option value="Equivocal">Equivocal</option>
                        </select>
                      )}
                      {inputType === "boolean" && (
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={param.normalRange === "Present"}
                            onCheckedChange={(val) =>
                              updateParam(index, "normalRange", val ? "Present" : "Absent")
                            }
                          />
                          <span className="text-sm">
                            {param.normalRange === "Present" ? "Present" : "Absent"}
                          </span>
                        </div>
                      )}
                      {inputType === "titer" && (
                        <Input
                          value={param.normalRange || ""}
                          onChange={(e) => updateParam(index, "normalRange", e.target.value)}
                          placeholder="e.g. 1:80"
                        />
                      )}
                      {inputType === "grading" && (
                        <select
                          className="border rounded p-2 w-full"
                          value={param.normalRange || ""}
                          onChange={(e) => updateParam(index, "normalRange", e.target.value)}
                        >
                          <option value="">Select</option>
                          <option value="Scanty">Scanty</option>
                          <option value="1+">1+</option>
                          <option value="2+">2+</option>
                          <option value="3+">3+</option>
                        </select>
                      )}
                      {inputType === "text" && (
                        <Textarea
                          value={
                            param.normalRange
                              ?.split(",")
                              .map((line) => line.trim())
                              .join("\n") || ""
                          }
                          onChange={(e) =>
                            updateParam(
                              index,
                              "normalRange",
                              e.target.value.split("\n").map((line) => line.trim()).join(", ")
                            )
                          }
                          placeholder="Enter description"
                        />
                      )}
                    </div>

                    {/* Delete Button */}
                    <div className="md:col-span-1 flex items-end">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteParam(index)}
                        className="h-10"
                      >
                        <Trash className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </ReactSortable>
        )}

        {localParams.length > 0 && (
          <div className="flex justify-end pt-2">
            <Button variant="outline" onClick={addParameter} className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              Add Parameter
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReferenceRangeEditor;

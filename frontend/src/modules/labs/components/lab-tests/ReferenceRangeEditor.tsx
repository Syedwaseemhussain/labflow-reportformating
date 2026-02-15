import React, { useEffect, useMemo, useState } from "react";
import { Trash, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ReactSortable } from "react-sortablejs";

interface Parameter {
  id: string;
  name: string;
  unit: string;
  normalRange?: string;
  group?: string;
}

interface Props {
  parameters: Parameter[];
  onChange: (updated: Parameter[]) => void;
}

/* ---------------- Input Type Detection ---------------- */
function detectInputType(param: Parameter):
  | "numeric"
  | "dropdown"
  | "boolean"
  | "titer"
  | "grading"
  | "text" {

  const range = (param.normalRange || "").toLowerCase();
  const unit = (param.unit || "").toLowerCase();

  if (/^(negative|positive|reactive|non-reactive|equivocal)$/i.test(range)) {
    return "dropdown";
  }
  if (/^(absent|present|detected|not detected)$/i.test(range)) {
    return "boolean";
  }
  if (unit.includes("titer") || range.includes("1:")) return "titer";
  if (/\b\d\+/.test(range)) return "grading";
  if (/^\s*[\d.]+\s*-\s*[\d.]+\s*$/.test(range)) return "numeric";
  return "text";
}

/* ---------------- Component ---------------- */
const ReferenceRangeEditor: React.FC<Props> = ({ parameters, onChange }) => {
  const [localParams, setLocalParams] = useState<Parameter[]>([]);
  const [groupingEnabled, setGroupingEnabled] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");

  /* ---------- Init ---------- */
  useEffect(() => {
    const withIds = parameters.map((p, i) => ({
      ...p,
      id: p.id || `${Date.now()}-${i}`,
    }));
    setLocalParams(withIds);
    setGroupingEnabled(withIds.some(p => p.group));
  }, [parameters]);

  /* ---------- Get All Unique Groups ---------- */
  const allGroups = useMemo(() => {
    const groups = new Set<string>();
    localParams.forEach(p => {
      if (p.group && p.group.trim()) {
        groups.add(p.group.trim());
      }
    });
    return Array.from(groups);
  }, [localParams]);

  /* ---------- Helpers ---------- */
  const updateParam = (index: number, field: keyof Parameter, value: any) => {
    const updated = [...localParams];
    updated[index] = { ...updated[index], [field]: value };
    setLocalParams(updated);
    onChange(updated);
  };

  const addParameter = (groupName?: string) => {
    const updated = [
      ...localParams,
      {
        id: Date.now().toString(),
        name: "",
        unit: "",
        normalRange: "",
        group: groupingEnabled ? (groupName || undefined) : undefined,
      },
    ];
    setLocalParams(updated);
    onChange(updated);
  };

  const deleteParam = (index: number) => {
    const updated = localParams.filter((_, i) => i !== index);
    setLocalParams(updated);
    onChange(updated);
  };

  const addNewGroup = () => {
    if (!newGroupName.trim()) return;

    // Add new group and a parameter in it
    const updated = [
      ...localParams,
      {
        id: Date.now().toString(),
        name: "",
        unit: "",
        normalRange: "",
        group: newGroupName.trim(),
      },
    ];
    setLocalParams(updated);
    onChange(updated);
    setNewGroupName(""); // Clear input
  };
  /* ---------- Custom Select Component (to avoid ShadCN error) ---------- */
  const GroupSelect = ({ value, onChange }: {
    value: string | undefined,
    onChange: (value: string | undefined) => void
  }) => {
    return (
      <div className="relative">
        <select
          className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          value={value || ""}
          onChange={(e) => {
            const val = e.target.value;
            onChange(val === "" ? undefined : val);
          }}
        >
          <option value="">Generic</option>
          {allGroups.map(group => (
            <option key={group} value={group}>
              {group}
            </option>
          ))}
        </select>
      </div>
    );
  };

  /* ---------------- Render ---------------- */
  return (
    <div className="space-y-6">
      <div className="bg-card border rounded-md p-4 shadow-sm">
        <h3 className="text-lg font-medium mb-3">Test Parameters</h3>

        {/* Grouping Toggle */}
        <div className="flex items-center gap-3 mb-4">
          <Checkbox
            id="grouping-toggle"
            checked={groupingEnabled}
            onCheckedChange={(v) => {
              const enabled = Boolean(v);
              setGroupingEnabled(enabled);

              if (!enabled) {
                const cleared = localParams.map(p => ({ ...p, group: undefined }));
                setLocalParams(cleared);
                onChange(cleared);
              }
            }}
          />
          <Label htmlFor="grouping-toggle" className="text-sm cursor-pointer">
            Enable grouping (optional – report display only)
          </Label>
        </div>

        {/* Add New Group Section */}
        {groupingEnabled && (
          <div className="mb-6 p-4 bg-muted/30 rounded-lg">
            <h4 className="font-medium mb-3">Manage Groups</h4>
            <div className="flex gap-2">
              <Input
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Enter new group name"
                className="flex-1"
              />
              <Button onClick={addNewGroup}>
                <Plus className="w-4 h-4 mr-2" />
                Add Group
              </Button>
            </div>

            {/* Existing Groups */}
            {allGroups.length > 0 && (
              <div className="mt-4">
                <p className="text-sm text-muted-foreground mb-2">Existing Groups:</p>
                <div className="flex flex-wrap gap-2">
                  {allGroups.map(group => (
                    <Button
                      key={group}
                      variant="outline"
                      size="sm"
                      onClick={() => addParameter(group)}
                    >
                      <Plus className="w-3 h-3 mr-1" />
                      Add to {group}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {localParams.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="mb-4">No parameters defined yet.</p>
            <Button variant="outline" onClick={() => addParameter()}>
              <Plus className="w-4 h-4 mr-2" />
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
            filter="textarea, input"
            preventOnFilter={false}
            className="space-y-4"
          >
            {localParams.map((param, index) => {
              const inputType = detectInputType(param);

              return (
                <div
                  key={param.id}
                  className="border rounded-lg p-4 bg-card"
                >
                  <div className="grid grid-cols-12 gap-4 items-start">

                    {/* DRAG HANDLE */}
                    <div className="col-span-1 flex items-center">
                      <span className="drag-handle cursor-move select-none">
                        ⠿
                      </span>
                    </div>

                    {/* NAME */}
                    <div className="col-span-3">
                      <Label>Parameter Name</Label>
                      <Input
                        value={param.name}
                        onChange={(e) =>
                          updateParam(index, "name", e.target.value)
                        }
                      />
                    </div>

                    {/* UNIT */}
                    <div className="col-span-2">
                      <Label>Unit</Label>
                      <Input
                        value={param.unit}
                        onChange={(e) =>
                          updateParam(index, "unit", e.target.value)
                        }
                      />
                    </div>

                    {/* GROUP SELECT */}
                    {groupingEnabled && (
                      <div className="col-span-2">
                        <Label>Group</Label>
                        <GroupSelect
                          value={param.group}
                          onChange={(val) =>
                            updateParam(index, "group", val)
                          }
                        />
                      </div>
                    )}

                    {/* RANGE */}
                    <div className="col-span-4">
                      <Label>Normal Range</Label>
                      <Textarea
                        rows={4}
                        className="font-mono text-sm"
                        value={
                          param.normalRange
                            ? param.normalRange
                              .replace(/\s*,\s*(?=[A-Za-z]+\s*:)/g, "; ") // convert comma to semicolon
                              .split(";")
                              .map((s) => s.trim())
                              //.filter(Boolean)
                              .join("\n")
                            : ""
                        } // show each rule on new line
                        onChange={(e) => {
                          const formatted = e.target.value
                            .split("\n")
                            .map((s) => s.trim())
                            //.filter(Boolean)
                            .join("; "); // store internally as semicolon separated
                          updateParam(index, "normalRange", formatted);
                        }}
                        placeholder={`Example:
Male: 10-20
Female: 8-18
New Born: 2-10
Kids (1-10 years): 4-14`}
                      />
                    </div>


                    {/* DELETE */}
                    <div className="col-span-1">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteParam(index)}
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
          <div className="flex justify-end pt-4 border-t mt-4">
            <Button variant="outline" onClick={() => addParameter()}>
              <Plus className="w-4 h-4 mr-2" />
              Add Parameter
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReferenceRangeEditor;
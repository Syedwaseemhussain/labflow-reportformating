import React, { useEffect, useState } from "react";
import { Trash, Plus } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { parameterSchema } from "@/modules/labs/schemas/parameterSchema";

//-----------------Validate  Parameters---------------------
function validateParameters(params: Parameter[]) {
  const errors: { [key: number]: any } = {};
  params.forEach((param, i) => {
    const result = parameterSchema.safeParse(param);
    if (!result.success) {
      errors[i] = {};
      result.error.errors.forEach(e => {
        errors[i][e.path[0] as string] = e.message;
      });
    }
  });
  return errors;
}

//-------------Duplicate Names-----------------
function normalizeParamName(name) {
  return name
    .replace(/\b(total|serum|plasma|blood)\b/gi, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}



interface Parameter {
  name: string;
  unit: string;
  normalRange?: string;
  min?: string;
  max?: string;
  maleMin?: string;
  maleMax?: string;
  femaleMin?: string;
  femaleMax?: string;
  isGenderSpecific?: boolean;
}

const unitMap: Record<string, string[]> = {
  Hematology: ["%", "10⁶/µL", "10³/µL", "fL", "pg"],
  Biochemistry: ["mg/dL", "mmol/L", "IU/L", "U/L", "g/dL", "µmol/L"],
  Serology: ["IU/mL", "S/CO", "Index", "Ratio"],
  Microbiology: ["CFU/mL", "Detected", "Not Detected", "Present", "Absent"],
  "Molecular Biology": ["copies/mL", "IU/mL"],
  Immunology: ["U/mL", "ng/mL", "pg/mL"],
  };

interface Props {
  parameters: Parameter[];
  onChange: (updated: Parameter[]) => void;
   testCategory?: string;
   errors?: { [key: number]: { [key: string]: string } };
}

const ReferenceRangeEditor: React.FC<Props> = ({ parameters, onChange, testCategory, errors  }) => {
  const [localParams, setLocalParams] = useState<Parameter[]>([]);
  const [localErrors, setLocalErrors] = useState<{ [key: number]: { [key: string]: string } }>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [indexToDelete, setIndexToDelete] = useState<number | null>(null);
  const availableUnits = unitMap[testCategory || ""] || [];

  const { toast } = useToast();

  useEffect(() => {
    const updated = parameters.map((param) => {
      const lower = param.normalRange?.replace(/[–—]/g, "-").toLowerCase() || "";
      const isGenderBased = lower.includes("male") && lower.includes("female");

      if (param.isGenderSpecific ?? isGenderBased) {
        const maleMatch = lower.match(/male[:\s]*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/);
        const femaleMatch = lower.match(/female[:\s]*(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/);

        return {
          ...param,
          isGenderSpecific: true,
          maleMin: param.maleMin ?? maleMatch?.[1] ?? "",
          maleMax: param.maleMax ?? maleMatch?.[2] ?? "",
          femaleMin: param.femaleMin ?? femaleMatch?.[1] ?? "",
          femaleMax: param.femaleMax ?? femaleMatch?.[2] ?? "",
        };
      }

      const simpleMatch = lower.match(/(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)/);

      return {
        ...param,
        isGenderSpecific: false,
        min: param.min ?? simpleMatch?.[1] ?? "",
        max: param.max ?? simpleMatch?.[2] ?? "",
      };
    });

    setLocalParams(updated);
  }, [parameters]);

  /*const validateField = (index: number, field: string, value: string): string | undefined => {
    if (["min", "max", "maleMin", "maleMax", "femaleMin", "femaleMax"].includes(field)) {
      if (value && !/^-?\d*\.?\d*$/.test(value)) {
        return "Please enter a valid number";
      }
    }
    return undefined;
  };*/

  const updateParam = (index: number, field: keyof Parameter, value: string | boolean) => {
    const updated = [...localParams];
    updated[index][field] = value as any;
    setLocalParams(updated);
    onChange(updated);

    // Zod-based validation for this param
      const result = parameterSchema.safeParse(updated[index]);
      setLocalErrors(prev => ({
        ...prev,
        [index]: result.success
          ? {}
          : result.error.errors.reduce((acc, curr) => {
              acc[curr.path[0] as string] = curr.message;
              return acc;
            }, {} as any)
      }));
    };

  const handleDeleteConfirmation = (index: number) => {
    setIndexToDelete(index);
    setConfirmOpen(true);
  };

  const handleDelete = () => {
    if (indexToDelete === null) return;

    const updated = [...localParams];
    updated.splice(indexToDelete, 1);
    setLocalParams(updated);
    onChange(updated);

    setLocalErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[indexToDelete];
      return newErrors;
    });

    toast({
      title: "Parameter removed",
      description: "The reference range parameter has been deleted.",
      variant: "destructive",
    });

    setConfirmOpen(false);
    setIndexToDelete(null);
  };

  const addParameter = () => {

    const newParam: Parameter = {
      name: "",
      unit: "",
      min: "",
      max: "",
      maleMin: "",
      maleMax: "",
      femaleMin: "",
      femaleMax: "",
      isGenderSpecific: false,
    };
    const updated = [...localParams, newParam];
    setLocalParams(updated);
    onChange(updated);

    toast({
      title: "Parameter added",
      description: "New reference range parameter has been added."
    });
  };

  return (
    <div className="space-y-6">
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this parameter? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="bg-card border rounded-md p-4 shadow-sm">
        <h3 className="text-lg font-medium mb-2">Reference Range Parameters</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Define normal test values and optionally specify gender-specific ranges.
        </p>

        <div className="grid grid-cols-11 gap-2 text-sm font-medium text-muted-foreground px-3 border-b pb-2 mb-4 hidden md:grid">
          <div className="col-span-3">Parameter Name</div>
          <div className="col-span-5 grid grid-cols-5">
            <div className="col-span-1"></div>
            <div className="col-span-2">Min</div>
            <div className="col-span-2">Max</div>
          </div>
          <div className="col-span-2">Unit</div>
          <div className="col-span-1"></div>
        </div>

        {localParams.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-muted-foreground mb-4">No parameters defined yet.</p>
            <Button
              variant="outline"
              onClick={addParameter}
              className="flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add First Parameter
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {localParams.map((param, index) => (
              <div
                key={index}
                className={cn(
                  "border rounded-lg p-4 transition-all",
                  "hover:border-primary/30 hover:bg-muted/30",
                  Object.values(errors[index] || {}).some(Boolean) && "border-destructive/30 bg-destructive/10"
                )}
              >
                <div className="md:hidden mb-2 font-medium text-base border-b pb-1">Parameter #{index + 1}</div>

                <div className="grid grid-cols-1 md:grid-cols-11 gap-4 md:gap-2 items-start">
                  <div className="md:col-span-3">
                    <Label htmlFor={`param-name-${index}`} className="md:sr-only mb-1 block">Name</Label>
                    <Input
                      id={`param-name-${index}`}
                      value={param.name}
                      onChange={(e) => {
                        const value = e.target.value;
                        // Prevent duplicate name except for current param
                        if (localParams.some((p, i) =>
                              i !== index && normalizeParamName(p.name ?? "") === normalizeParamName(value))
                          ) {
                          toast({
                            title: "Duplicate Parameter",
                            description: "A parameter with this name already exists.",
                            variant: "destructive"
                          });
                          return;
                        }
                        updateParam(index, "name", value);
                      }}
                      placeholder="Parameter Name"
                      className="w-full"
                    />

                  </div>

                  {param.isGenderSpecific ? (
                    <div className="md:col-span-5 space-y-3">
                      <div className="grid grid-cols-5 gap-2 items-center">
                        <Label className="col-span-1 font-medium text-sm">Male</Label>
                        <div className="col-span-2">
                          <Input
                            type="text"
                            className={cn(
                              "text-sm",
                              errors[index]?.maleMin && "border-destructive"
                            )}
                            placeholder="Min"
                            value={param.maleMin || ""}
                            onChange={(e) => updateParam(index, "maleMin", e.target.value)}
                          />
                          {errors[index]?.maleMin && (
                            <p className="text-xs text-destructive mt-1">{errors[index].maleMin}</p>
                          )}
                        </div>
                        <div className="col-span-2">
                          <Input
                            type="text"
                            className={cn(
                              "text-sm",
                              errors[index]?.maleMax && "border-destructive"
                            )}
                            placeholder="Max"
                            value={param.maleMax || ""}
                            onChange={(e) => updateParam(index, "maleMax", e.target.value)}
                          />
                          {errors[index]?.maleMax && (
                            <p className="text-xs text-destructive mt-1">{errors[index].maleMax}</p>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-5 gap-2 items-center">
                        <Label className="col-span-1 font-medium text-sm">Female</Label>
                        <div className="col-span-2">
                          <Input
                            type="text"
                            className={cn(
                              "text-sm",
                              errors[index]?.femaleMin && "border-destructive"
                            )}
                            placeholder="Min"
                            value={param.femaleMin || ""}
                            onChange={(e) => updateParam(index, "femaleMin", e.target.value)}
                          />
                          {errors[index]?.femaleMin && (
                            <p className="text-xs text-destructive mt-1">{errors[index].femaleMin}</p>
                          )}
                        </div>
                        <div className="col-span-2">
                          <Input
                            type="text"
                            className={cn(
                              "text-sm",
                              errors[index]?.femaleMax && "border-destructive"
                            )}
                            placeholder="Max"
                            value={param.femaleMax || ""}
                            onChange={(e) => updateParam(index, "femaleMax", e.target.value)}
                          />
                          {errors[index]?.femaleMax && (
                            <p className="text-xs text-destructive mt-1">{errors[index].femaleMax}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="hidden md:block md:col-span-1"></div>
                      <div className="md:col-span-2">
                        <Label htmlFor={`param-min-${index}`} className="md:sr-only mb-1 block">Min</Label>
                        <Input
                          id={`param-min-${index}`}
                          value={param.min || ""}
                          onChange={(e) => updateParam(index, "min", e.target.value)}
                          placeholder="Min"
                          className={cn(errors[index]?.min && "border-destructive")}
                        />
                        {errors[index]?.min && (
                          <p className="text-xs text-destructive mt-1">{errors[index].min}</p>
                        )}
                      </div>
                      <div className="md:col-span-2">
                        <Label htmlFor={`param-max-${index}`} className="md:sr-only mb-1 block">Max</Label>
                        <Input
                          id={`param-max-${index}`}
                          value={param.max || ""}
                          onChange={(e) => updateParam(index, "max", e.target.value)}
                          placeholder="Max"
                          className={cn(errors[index]?.max && "border-destructive")}
                        />
                        {errors[index]?.max && (
                          <p className="text-xs text-destructive mt-1">{errors[index].max}</p>
                        )}
                      </div>
                    </>
                  )}

                  <div className="md:col-span-2">
                    <Label htmlFor={`param-unit-${index}`} className="md:sr-only mb-1 block">Unit</Label>
                    <Input
                        id={`param-unit-${index}`}
                        value={param.unit}
                        onChange={(e) => updateParam(index, "unit", e.target.value)}
                        list={`unit-options-${index}`}
                        placeholder="Select or enter unit"
                        className="w-full text-center"
                    />
                      <datalist id={`unit-options-${index}`}>
                        {availableUnits.map((unit) => (
                          <option key={unit} value={unit} />
                        ))}
                      </datalist>
                  </div>

                  <div className="md:col-span-1 flex items-center justify-end">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={(e) => {
                        e.preventDefault(); // stop unintended form submit
                        e.stopPropagation(); // stop dialog from closing due to bubbling
                        handleDeleteConfirmation(index);
                      }}
                      className="h-10"
                    >

                      <Trash className="w-4 h-4" />
                      <span className="ml-2 md:sr-only">Delete</span>
                    </Button>
                  </div>
                </div>

                <div className="flex items-center space-x-2 mt-4 pt-2 border-t">
                  <Checkbox
                    id={`gender-toggle-${index}`}
                    checked={!!param.isGenderSpecific}
                    onCheckedChange={(val) => {
                      updateParam(index, "isGenderSpecific", !!val);
                      if (!val) {
                        updateParam(index, "maleMin", "");
                        updateParam(index, "maleMax", "");
                        updateParam(index, "femaleMin", "");
                        updateParam(index, "femaleMax", "");
                      }
                    }}
                  />
                  <Label htmlFor={`gender-toggle-${index}`} className="text-sm cursor-pointer">
                    Enable gender-specific ranges
                  </Label>
                </div>
              </div>
            ))}

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                onClick={addParameter}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Parameter
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReferenceRangeEditor;
import React, { useEffect, useState } from "react";
import { Trash } from "lucide-react";

interface Parameter {
  name: string;
  unit: string;
  normalRange: string;
  min?: string;
  max?: string;
  maleMin?: string;
  maleMax?: string;
  femaleMin?: string;
  femaleMax?: string;
}

interface Props {
  parameters: Parameter[];
  onChange: (updated: Parameter[]) => void;
}

const ReferenceRangeEditor: React.FC<Props> = ({ parameters, onChange }) => {
  const [localParams, setLocalParams] = useState<Parameter[]>([]);

  useEffect(() => {
    const updated = parameters.map((param) => {
      const lower = param.normalRange?.toLowerCase();
      if (lower.includes("male") && lower.includes("female")) {
        const maleMatch = lower.match(/male[:\s]*(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);
        const femaleMatch = lower.match(/female[:\s]*(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/);
        return {
          ...param,
          maleMin: maleMatch?.[1] || "",
          maleMax: maleMatch?.[2] || "",
          femaleMin: femaleMatch?.[1] || "",
          femaleMax: femaleMatch?.[2] || ""
        };
      } else {
        const range = extractMinMax(param.normalRange);
        return { ...param, ...range };
      }
    });
    setLocalParams(updated);
  }, [parameters]);

  const extractMinMax = (range: string | undefined): { min?: string; max?: string } => {
    if (!range) return {};
    const simpleRange = range.match(/^(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)/);
    if (simpleRange) return { min: simpleRange[1], max: simpleRange[2] };
    return {};
  };

  const updateParam = (index: number, field: keyof Parameter, value: string) => {
    const updated = [...localParams];
    updated[index][field] = value;
    setLocalParams(updated);
    onChange(updated);
  };

  const removeParam = (index: number) => {
    const confirm = window.confirm("Are you sure you want to delete this parameter?");
    if (!confirm) return;
    const updated = [...localParams];
    updated.splice(index, 1);
    setLocalParams(updated);
    onChange(updated);
  };

  return (
   <div className="space-y-4">
     <div className="grid grid-cols-11 gap-2 text-xs font-semibold text-muted-foreground px-3">
       <div className="col-span-3">Name</div>
       <div className="col-span-5 grid grid-cols-5">
         <div className="col-span-1"></div>
         <div className="col-span-2">Min</div>
         <div className="col-span-2">Max</div>
       </div>
       <div className="col-span-2">Unit</div>
       <div className="col-span-1">Delete</div>
     </div>

     {localParams.map((param, index) => {
       const isGenderBased = param.maleMin || param.femaleMin;

       return (
         <div key={index} className="border p-3 rounded min-h-[90px]">
           <div className="grid grid-cols-11 gap-2 items-stretch">
             {/* Name Field */}
             <input
               value={param.name}
               onChange={(e) => updateParam(index, "name", e.target.value)}
               placeholder="Parameter Name"
               className="col-span-3 border p-2 rounded h-full"
             />

             {/* Min/Max Group */}
             {isGenderBased ? (
               <div className="col-span-5 space-y-1 h-full flex flex-col justify-center">
                 <div className="grid grid-cols-5 gap-1 items-center">
                   <span className="col-span-1 font-medium text-sm">Male</span>
                   <input
                     type="text"
                     className="col-span-2 border p-1 rounded text-sm"
                     placeholder="Min"
                     value={param.maleMin || ""}
                     onChange={(e) => updateParam(index, "maleMin", e.target.value)}
                   />
                   <input
                     type="text"
                     className="col-span-2 border p-1 rounded text-sm"
                     placeholder="Max"
                     value={param.maleMax || ""}
                     onChange={(e) => updateParam(index, "maleMax", e.target.value)}
                   />
                 </div>
                 <div className="grid grid-cols-5 gap-1 items-center">
                   <span className="col-span-1 font-medium text-sm">Female</span>
                   <input
                     type="text"
                     className="col-span-2 border p-1 rounded text-sm"
                     placeholder="Min"
                     value={param.femaleMin || ""}
                     onChange={(e) => updateParam(index, "femaleMin", e.target.value)}
                   />
                   <input
                     type="text"
                     className="col-span-2 border p-1 rounded text-sm"
                     placeholder="Max"
                     value={param.femaleMax || ""}
                     onChange={(e) => updateParam(index, "femaleMax", e.target.value)}
                   />
                 </div>
               </div>
             ) : (
               <>
                 <input
                   value={param.min || ""}
                   onChange={(e) => updateParam(index, "min", e.target.value)}
                   className="col-span-2 border p-2 rounded h-full"
                   placeholder="Min"
                 />
                 <input
                   value={param.max || ""}
                   onChange={(e) => updateParam(index, "max", e.target.value)}
                   className="col-span-2 border p-2 rounded h-full"
                   placeholder="Max"
                 />
               </>
             )}

             {/* Unit Field */}
             <div className="col-span-2 flex items-center h-full">
               <input
                 value={param.unit}
                 onChange={(e) => updateParam(index, "unit", e.target.value)}
                 className="w-full border p-2 rounded text-center"
                 placeholder="Unit"
               />
             </div>

             {/* Delete Icon */}
             <div className="col-span-1 flex items-center justify-center h-full">
               <button
                 type="button"
                 onClick={() => removeParam(index)}
                 className="text-red-600 hover:bg-red-50 rounded p-2"
               >
                 <Trash className="w-4 h-4" />
               </button>
             </div>
           </div>
         </div>
       );
     })}
   </div>


  );
};

export default ReferenceRangeEditor;
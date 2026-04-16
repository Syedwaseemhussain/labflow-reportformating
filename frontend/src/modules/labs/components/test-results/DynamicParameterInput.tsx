import { Input } from "@/components/ui/input";
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from "@/components/ui/select";
import { useState, useEffect } from "react"; // ✅ ADD useEffect

interface Classification {
    inputType: "text" | "number" | "dropdown" | "time";
    options?: string[];
    min?: number;
    max?: number;
}

interface Parameter {
    value?: string;
    result?: string;
    classification?: Classification;
    name?: string;
}

interface DynamicParameterInputProps {
    param: Parameter;
    onChange: (value: string) => void;
    onKeyDown?: (e: React.KeyboardEvent) => void;
}
// AUTO-CAPITALIZE FUNCTION
const autoCapitalize = (text: string): string => {
    if (!text) return text;

    return text
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
};

export function DynamicParameterInput({ param, onChange, onKeyDown }: DynamicParameterInputProps) {
    const classification = param.classification || { inputType: "text" };
    const [isCustom, setIsCustom] = useState(false);

    // ✅ ADD THIS useEffect TO DETECT CUSTOM VALUES
    useEffect(() => {
        if (classification.inputType === "dropdown" && param.value) {
            const isValueInOptions = classification.options?.includes(param.value);
            setIsCustom(!isValueInOptions && param.value !== "");
        }
    }, [param.value, classification.inputType, classification.options]);

    // ✅ SIMPLE TEXT INPUT WITH AUTO-CAPITALIZE
    if (classification.inputType === "text") {
        return (
            <Input
                type="text"
                data-value-input
                value={param.value ?? ""}
                onChange={(e) => {
                    const capitalized = autoCapitalize(e.target.value);
                    onChange(capitalized);
                }}
                onKeyDown={onKeyDown}
                placeholder={`Enter ${param.name || "result"}`}
            />
        );
    }

    // 🔹 Dropdown with Custom Option
    if (classification.inputType === "dropdown") {
        const handleSelectChange = (value: string) => {
            if (value === "__custom__") {
                setIsCustom(true);
                onChange(""); // Clear value for custom input
            } else {
                setIsCustom(false);
                onChange(value);
            }
        };

        return (
            <div className="flex gap-2">
                {!isCustom ? (
                    <Select
                        value={param.value || ""}
                        onValueChange={handleSelectChange}
                    >
                        <SelectTrigger
                            className="flex-1"
                            data-value-input
                        >
                            <SelectValue placeholder={`Select ${param.name || "value"}`} />
                        </SelectTrigger>
                        <SelectContent>
                            {classification.options?.map((opt) => (
                                <SelectItem key={opt} value={opt}>
                                    {opt}
                                </SelectItem>
                            ))}
                            <SelectItem value="__custom__">
                                ✏️ Custom Value
                            </SelectItem>
                        </SelectContent>
                    </Select>
                ) : (
                    <Input
                        data-value-input
                        value={param.value || ""}
                        onChange={(e) => {
                            const capitalized = autoCapitalize(e.target.value);
                            onChange(capitalized);
                        }}
                        onKeyDown={onKeyDown}
                        placeholder={`Enter custom ${param.name || "value"}`}
                        onBlur={() => {
                            if (!param.value?.trim()) {
                                setIsCustom(false); // Go back to dropdown if empty
                            }
                        }}
                    />
                )}
            </div>
        );
    }

    // 🔹 Numeric input
    if (classification.inputType === "number") {
        return (
            <Input
                type="text"   // IMPORTANT: allow ranges like 1-2, <5, >10
                data-value-input
                value={param.value ?? ""}
                onChange={(e) => {
                    const val = e.target.value;

                    // allow pure number
                    if (/^-?\d*\.?\d*$/.test(val)) {
                        onChange(val);
                        return;
                    }

                    // allow range (1-2)
                    if (/^\d*\.?\d*\s*-\s*\d*\.?\d*$/.test(val)) {
                        onChange(val);
                        return;
                    }

                    // allow <5 or >10
                    if (/^[<>]\s*\d*\.?\d*$/.test(val)) {
                        onChange(val);
                        return;
                    }

                    // allow empty
                    if (val === "") {
                        onChange("");
                    }
                }}
                onKeyDown={onKeyDown}
                placeholder={`Enter value e.g. 5, 1-2, <5`}
            />
        );
    }

    // 🔹 Time input (minutes + seconds)
    if (classification.inputType === "time") {
        const [min = "", sec = "00"] = (param.value || "").split(":");

        const handleMinChange = (val: string) => {
            if (/^\d*$/.test(val)) {
                const newVal = `${val || "0"}:${sec || "00"}`;
                onChange(newVal);
            }
        };

        const handleSecChange = (val: string) => {
            if (/^\d*$/.test(val) && Number(val) <= 59) {
                const padded = val.padStart(2, "0");
                const newVal = `${min || "0"}:${padded}`;
                onChange(newVal);
            }
        };

        return (
            <div className="flex items-center gap-2">
                <Input
                    type="number"
                    data-value-input
                    value={min}
                    onChange={(e) => handleMinChange(e.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="min"
                    className="w-20"
                />
                <span className="text-sm text-muted-foreground">min</span>

                <Input
                    type="number"
                    data-value-input
                    value={sec}
                    min={0}
                    max={59}
                    onChange={(e) => handleSecChange(e.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="sec"
                    className="w-20"
                />
                <span className="text-sm text-muted-foreground">sec</span>
            </div>
        );
    }


    // 🔹 Default text input
    return (
        <Input
            type="text"
            data-value-input
            value={param.value ?? ""}
            onChange={(e) => {
                const capitalized = autoCapitalize(e.target.value);
                onChange(capitalized);
            }}
            onKeyDown={onKeyDown}
            placeholder={`Enter ${param.name || "result"}`}
        />
    );
}
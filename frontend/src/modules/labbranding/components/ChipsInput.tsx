import { useState, useRef } from "react";
import { Input } from "@/components/ui/input";
import { X, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

// Helper: shrink input when chips > 0
function getInputWidth(val: string) {
  if (val.length === 0) return "4ch";
  if (val.length > 30) return "16ch";
  return Math.max(4, Math.min(val.length + 1, 20)) + "ch";
}

export function ChipsInput({ value, onChange, placeholder }) {
  const [input, setInput] = useState("");
  const inputRef = useRef(null);

  const addChip = () => {
    const chip = input.trim();
    if (chip && !value.includes(chip)) {
      onChange([...value, chip]);
      setInput("");
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  };

  return (
    <div
      className="border rounded flex flex-wrap items-center gap-1 min-h-10 px-2 py-1 bg-background focus-within:ring-2 ring-primary transition-all"
      style={{ cursor: "text", maxWidth: 420, overflowX: "auto" }}
      onClick={() => inputRef.current?.focus()}
    >
      {value.map((chip, i) => (
        <span
          key={i}
          className="inline-flex items-center bg-primary/10 border border-primary/20 rounded px-2 py-0.5 text-xs font-medium"
        >
          {chip}
          <X
            className="ml-1 cursor-pointer w-3 h-3"
            onClick={e => {
              e.stopPropagation();
              onChange(value.filter((_, idx) => idx !== i));
            }}
          />
        </span>
      ))}

      {/* Input & + Button in a flex row */}
      <div className="flex items-center">
        <Input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder={placeholder}
          className="border-0 shadow-none focus-visible:ring-0 px-1 py-0 text-xs h-7 w-auto"
          style={{
            minWidth: "4ch",
            width: getInputWidth(input),
            maxWidth: "120px",
            outline: "none",
            boxShadow: "none",
          }}
          onKeyDown={e => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addChip();
            }
            if (e.key === "Backspace" && input.length === 0 && value.length > 0) {
              // Remove last chip
              onChange(value.slice(0, value.length - 1));
            }
          }}
        />
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="w-7 h-7 ml-1 p-0"
          onClick={addChip}
          tabIndex={-1}
          disabled={!input.trim()}
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api";

export function StockThresholdInput({ value, onChange, batchId, unit }) {
  const [inputValue, setInputValue] = useState(value ?? "");
  const [loading, setLoading] = useState(false);

  // Default threshold logic
  const placeholder = ["ml", "l", "liter", "litre"].includes((unit || "").toLowerCase()) ? 70 : 25;

  async function handleBlur() {
    if (inputValue === value || inputValue === "" && !value) return; // No change
    setLoading(true);
    try {
      await apiClient.patch(`/lab-active-stock/${batchId}`, {
        activeLowStockThreshold: inputValue === "" ? null : Number(inputValue)
      });
      onChange?.(inputValue === "" ? null : Number(inputValue));
    } catch (err) {
      alert("Failed to update threshold");
      setInputValue(value ?? "");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-1">
      <input
        type="number"
        min={0}
        value={inputValue}
        placeholder={placeholder}
        onChange={e => setInputValue(e.target.value)}
        onBlur={handleBlur}
        className="w-20 px-2 py-1 border rounded text-sm focus:outline-none"
        style={{ textAlign: "right" }}
        disabled={loading}
      />
      {loading && <Loader2 className="animate-spin w-4 h-4" />}
    </div>
  );
}

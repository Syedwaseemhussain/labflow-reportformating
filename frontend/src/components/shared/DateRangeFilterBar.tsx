
// src/components/shared/DateRangeFilterBar

import { useEffect } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  rangeOption: string;
  setRangeOption: (val: string) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
}

export const DateRangeFilterBar = ({
  rangeOption,
  setRangeOption,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
}: Props) => {
  const formatInput = (d: Date) => d.toISOString().split("T")[0];

  const formatEndOfDay = (d: Date) => {
    const end = new Date(d);
    end.setHours(23, 59, 59, 999);
    return formatInput(end);
  };

  useEffect(() => {
    const today = new Date();

    switch (rangeOption) {
      case "today":
        setStartDate(formatInput(today));
        setEndDate(formatEndOfDay(today));
        break;

      case "yesterday":
        const yest = new Date(today);
        yest.setDate(yest.getDate() - 1);
        setStartDate(formatInput(yest));
        setEndDate(formatEndOfDay(yest));
        break;

      case "7days":
        const start7 = new Date(today);
        start7.setDate(today.getDate() - 6);
        setStartDate(formatInput(start7));
        setEndDate(formatEndOfDay(today));
        break;

      case "thisMonth":
        const startMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        setStartDate(formatInput(startMonth));
        setEndDate(formatEndOfDay(today));
        break;

      case "lastMonth":
        const startLast = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const endLast = new Date(today.getFullYear(), today.getMonth(), 0);
        setStartDate(formatInput(startLast));
        setEndDate(formatEndOfDay(endLast));
        break;
    }
  }, [rangeOption]);

  return (
    <div className="mb-4 flex flex-col md:flex-row justify-between gap-4">
      <div className="flex flex-col">
        {/*<Label className="text-sm font-medium">Date Range</Label>*/}
        <Select value={rangeOption} onValueChange={setRangeOption}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Select Range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="yesterday">Yesterday</SelectItem>
            <SelectItem value="7days">Last 7 Days</SelectItem>
            <SelectItem value="thisMonth">This Month</SelectItem>
            <SelectItem value="lastMonth">Last Month</SelectItem>
            <SelectItem value="custom">Custom Range</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {rangeOption === "custom" && (
        <div className="flex items-end gap-3">
          <div className="flex flex-col">
            <Label className="text-xs">Start</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="flex flex-col">
            <Label className="text-xs">End</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>
      )}
    </div>
  );
};

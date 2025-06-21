import { useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  const formatStartOfDay = (d: Date) => {
    const start = new Date(d);
    start.setHours(0, 0, 0, 0);
    return start.toISOString();
  };

  const formatEndOfDay = (d: Date) => {
    const end = new Date(d);
    end.setHours(23, 59, 59, 999);
    return end.toISOString();
  };

  useEffect(() => {
    const today = new Date();

    switch (rangeOption) {
      case "today": {
        setStartDate(formatStartOfDay(today));
        setEndDate(formatEndOfDay(today));
        break;
      }
      case "yesterday": {
        const yest = new Date(today);
        yest.setDate(today.getDate() - 1);
        setStartDate(formatStartOfDay(yest));
        setEndDate(formatEndOfDay(yest));
        break;
      }
      case "7days": {
        const start7 = new Date(today);
        start7.setDate(today.getDate() - 6); // inclusive of today
        setStartDate(formatStartOfDay(start7));
        setEndDate(formatEndOfDay(today));
        break;
      }
      case "thisMonth": {
        const start = new Date(today.getFullYear(), today.getMonth(), 1);
        setStartDate(formatStartOfDay(start));
        setEndDate(formatEndOfDay(today));
        break;
      }
      case "lastMonth": {
        const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const end = new Date(today.getFullYear(), today.getMonth(), 0);
        setStartDate(formatStartOfDay(start));
        setEndDate(formatEndOfDay(end));
        break;
      }
    }
  }, [rangeOption]);

  return (
    <div className="mb-4 flex flex-col md:flex-row justify-between gap-4">
      <div className="flex flex-col">
        <Select value={rangeOption} onValueChange={setRangeOption}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Select Range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="yesterday">Yesterday</SelectItem>
            <SelectItem value="7days">7 Days</SelectItem>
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
            <Input
              type="date"
              value={startDate.split("T")[0]}
              onChange={(e) => {
                const selected = new Date(e.target.value);
                setStartDate(formatStartOfDay(selected));
              }}
            />
          </div>
          <div className="flex flex-col">
            <Label className="text-xs">End</Label>
            <Input
              type="date"
              value={endDate.split("T")[0]}
              onChange={(e) => {
                const selected = new Date(e.target.value);
                setEndDate(formatEndOfDay(selected));
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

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
import {
  getTodayLabRange,
  getYesterdayLabRange,
  getLastNDaysLabRange,
  getLabDayRange,
  getThisMonthLabRange,
  getLastMonthLabRange,
} from "@/lib/dateUtils";

interface Props {
  rangeOption: string;
  setRangeOption: (val: string) => void;
  startDate: string;
  setStartDate: (val: string) => void;
  endDate: string;
  setEndDate: (val: string) => void;
  labTimezone: string;
}

export const DateRangeFilterBar = ({
  rangeOption,
  setRangeOption,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  labTimezone,
}: Props) => {
  useEffect(() => {
    switch (rangeOption) {
      case "today": {
        const { start, end } = getTodayLabRange(labTimezone);
        setStartDate(start);
        setEndDate(end);
        break;
      }
      case "yesterday": {
        const { start, end } = getYesterdayLabRange(labTimezone);
        setStartDate(start);
        setEndDate(end);
        break;
      }
      case "7days": {
        const { start, end } = getLastNDaysLabRange(7, labTimezone);
        setStartDate(start);
        setEndDate(end);
        break;
      }
      case "thisMonth": {
        const { start, end } = getThisMonthLabRange(labTimezone);
        setStartDate(start);
        setEndDate(end);
        break;
      }
      case "lastMonth": {
        const { start, end } = getLastMonthLabRange(labTimezone);
        setStartDate(start);
        setEndDate(end);
        break;
      }
      default:
        break;
    }
  }, [rangeOption, labTimezone]);

  // Handlers for custom range
  const handleCustomStartDate = (val: string) => {
    const { start } = getLabDayRange(val, labTimezone);
    setStartDate(start);
  };
  const handleCustomEndDate = (val: string) => {
    const { end } = getLabDayRange(val, labTimezone);
    setEndDate(end);
  };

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
              value={startDate ? startDate.split("T")[0] : ""}
              onChange={(e) => handleCustomStartDate(e.target.value)}
            />
          </div>
          <div className="flex flex-col">
            <Label className="text-xs">End</Label>
            <Input
              type="date"
              value={endDate ? endDate.split("T")[0] : ""}
              onChange={(e) => handleCustomEndDate(e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

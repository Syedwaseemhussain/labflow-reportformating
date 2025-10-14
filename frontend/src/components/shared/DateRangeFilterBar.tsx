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
  getLabDayStart, getLabDayEnd,
} from "@/lib/dateUtils";
import dayjs from "dayjs";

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
  // ✅ FIXED HANDLERS
  const handleCustomStartDate = (val: string) => {
    if (!val) return;

    const start = getLabDayStart(val, labTimezone);
    setStartDate(start);

    // If end date is not set or is before start, set end to same day
    if (!endDate || new Date(endDate) < new Date(start)) {
      const end = getLabDayEnd(val, labTimezone);
      setEndDate(end);
    }
  };

  const handleCustomEndDate = (val: string) => {
    if (!val) return;

    const end = getLabDayEnd(val, labTimezone);
    setEndDate(end);

    // If start date is not set or is after end, set start to same day
    if (!startDate || new Date(startDate) > new Date(end)) {
      const start = getLabDayStart(val, labTimezone);
      setStartDate(start);
    }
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
              value={startDate ? dayjs(startDate).tz(labTimezone).format("YYYY-MM-DD") : ""}
              onChange={(e) => handleCustomStartDate(e.target.value)}
            />
          </div>
          <div className="flex flex-col">
            <Label className="text-xs">End</Label>
            <Input
              type="date"
              value={endDate ? dayjs(endDate).tz(labTimezone).format("YYYY-MM-DD") : ""}
              onChange={(e) => handleCustomEndDate(e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  );
};

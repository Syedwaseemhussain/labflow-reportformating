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

  // ✅ Get today's date in lab timezone for max date restriction
  const getTodayDate = () => {
    return dayjs().tz(labTimezone).format("YYYY-MM-DD");
  };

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
          <SelectTrigger className="w-[200px] dark:bg-gray-800 dark:border-gray-600 dark:text-white">
            <SelectValue placeholder="Select Range" />
          </SelectTrigger>
          <SelectContent className="dark:bg-gray-800 dark:border-gray-600">
            <SelectItem 
              value="today" 
              className="dark:text-gray-300 dark:focus:bg-gray-700"
            >
              Today
            </SelectItem>
            <SelectItem 
              value="yesterday" 
              className="dark:text-gray-300 dark:focus:bg-gray-700"
            >
              Yesterday
            </SelectItem>
            <SelectItem 
              value="7days" 
              className="dark:text-gray-300 dark:focus:bg-gray-700"
            >
              Last 7 Days
            </SelectItem>
            <SelectItem 
              value="thisMonth" 
              className="dark:text-gray-300 dark:focus:bg-gray-700"
            >
              This Month
            </SelectItem>
            <SelectItem 
              value="lastMonth" 
              className="dark:text-gray-300 dark:focus:bg-gray-700"
            >
              Last Month
            </SelectItem>
            <SelectItem 
              value="custom" 
              className="dark:text-gray-300 dark:focus:bg-gray-700"
            >
              Custom Range
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {rangeOption === "custom" && (
        <div className="flex items-end gap-3">
          <div className="flex flex-col">
            <Label className="text-xs dark:text-gray-300">Start Date</Label>
            <Input
              type="date"
              value={startDate ? dayjs(startDate).tz(labTimezone).format("YYYY-MM-DD") : ""}
              onChange={(e) => handleCustomStartDate(e.target.value)}
              className="dark:bg-gray-800 dark:border-gray-600 dark:text-white dark:[color-scheme:dark]"
              max={getTodayDate()} // ✅ Future dates restrict karein
            />
          </div>
          <div className="flex flex-col">
            <Label className="text-xs dark:text-gray-300">End Date</Label>
            <Input
              type="date"
              value={endDate ? dayjs(endDate).tz(labTimezone).format("YYYY-MM-DD") : ""}
              onChange={(e) => handleCustomEndDate(e.target.value)}
              className="dark:bg-gray-800 dark:border-gray-600 dark:text-white dark:[color-scheme:dark]"
              max={getTodayDate()} // ✅ Future dates restrict karein
            />
          </div>
        </div>
      )}
    </div>
  );
};
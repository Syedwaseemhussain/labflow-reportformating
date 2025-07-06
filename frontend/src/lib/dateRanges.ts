import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
dayjs.extend(utc);

export function getUtcRangeForDay(date: string | dayjs.Dayjs) {
  const d = dayjs(date);
  return {
    startUTC: d.startOf("day").utc().toISOString(),
    endUTC: d.endOf("day").utc().toISOString(),
  };
}

export function getUtcRangeForPeriod(option: string, customStart?: string, customEnd?: string) {
  if (option === "today") {
    return getUtcRangeForDay(dayjs());
  }
  if (option === "yesterday") {
    return getUtcRangeForDay(dayjs().subtract(1, "day"));
  }
  if (option === "7days") {
    return {
      startUTC: dayjs().subtract(6, "day").startOf("day").utc().toISOString(),
      endUTC: dayjs().endOf("day").utc().toISOString(),
    };
  }
  if (option === "thisMonth") {
    return {
      startUTC: dayjs().startOf("month").utc().toISOString(),
      endUTC: dayjs().endOf("month").utc().toISOString(),
    };
  }
  if (option === "lastMonth") {
    return {
      startUTC: dayjs().subtract(1, "month").startOf("month").utc().toISOString(),
      endUTC: dayjs().subtract(1, "month").endOf("month").utc().toISOString(),
    };
  }
  if (option === "custom" && customStart && customEnd) {
    return {
      startUTC: dayjs(customStart).startOf("day").utc().toISOString(),
      endUTC: dayjs(customEnd).endOf("day").utc().toISOString(),
    };
  }
  // Default to last 7 days
  return {
    startUTC: dayjs().subtract(6, "day").startOf("day").utc().toISOString(),
    endUTC: dayjs().endOf("day").utc().toISOString(),
  };
}

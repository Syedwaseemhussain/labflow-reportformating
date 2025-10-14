// lib/dateUtils.ts
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
dayjs.extend(utc);
dayjs.extend(timezone);

/**
 * Returns the UTC ISO start and end of a given day in lab timezone.
 * - Pass date as string, Date, or Dayjs (defaults to now).
 * - Output: { start: ISOString, end: ISOString }
 */
export function getLabDayStart(date = new Date(), labTimezone = "Asia/Karachi") {
  return dayjs(date).tz(labTimezone).startOf("day").utc().toISOString();
}

export function getLabDayEnd(date = new Date(), labTimezone = "Asia/Karachi") {
  return dayjs(date).tz(labTimezone).endOf("day").utc().toISOString();
}

export function getLabDayRange(date = new Date(), labTimezone = "Asia/Karachi") {
  return {
    start: getLabDayStart(date, labTimezone),
    end: getLabDayEnd(date, labTimezone)
  };
}

export function getTodayLabRange(labTimezone = "Asia/Karachi") {
  const today = dayjs().tz(labTimezone);
  return {
    start: today.startOf("day").utc().toISOString(),
    end: today.endOf("day").utc().toISOString()
  };
}

export function getYesterdayLabRange(labTimezone = "Asia/Karachi") {
  const yesterday = dayjs().tz(labTimezone).subtract(1, "day");
  return {
    start: yesterday.startOf("day").utc().toISOString(),
    end: yesterday.endOf("day").utc().toISOString()
  };
}

export function getLastNDaysLabRange(n: number, labTimezone = "Asia/Karachi") {
  const start = dayjs().tz(labTimezone).subtract(n - 1, "day").startOf("day").utc().toISOString();
  const end = dayjs().tz(labTimezone).endOf("day").utc().toISOString();
  return { start, end };
}

export function getThisMonthLabRange(labTimezone = "Asia/Karachi") {
  const start = dayjs().tz(labTimezone).startOf("month").utc().toISOString();
  const end = dayjs().tz(labTimezone).endOf("day").utc().toISOString();
  return { start, end };
}

export function getLastMonthLabRange(labTimezone = "Asia/Karachi") {
  const start = dayjs().tz(labTimezone).subtract(1, "month").startOf("month").utc().toISOString();
  const end = dayjs().tz(labTimezone).subtract(1, "month").endOf("month").utc().toISOString();
  return { start, end };
}

export function labFormatDateDisplay(iso: string, labTimezone = "Asia/Karachi") {
  return dayjs(iso).tz(labTimezone).format("YYYY-MM-DD HH:mm");
}

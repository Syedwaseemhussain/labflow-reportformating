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
export function getLabDayRange(
  date: string | Date | dayjs.Dayjs = new Date(),
  labTimezone = "Asia/Karachi"
) {
  const start = dayjs(date).tz(labTimezone).startOf("day").utc().toISOString();
  const end = dayjs(date).tz(labTimezone).endOf("day").utc().toISOString();
  return { start, end };
}

export function getTodayLabRange(labTimezone = "Asia/Karachi") {
  return getLabDayRange(new Date(), labTimezone);
}

export function getYesterdayLabRange(labTimezone = "Asia/Karachi") {
  return getLabDayRange(dayjs().subtract(1, "day"), labTimezone);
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

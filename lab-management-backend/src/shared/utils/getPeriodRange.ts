const dayjs = require("dayjs");
const utc = require("dayjs/plugin/utc");
const timezone = require("dayjs/plugin/timezone");
const quarterOfYear = require("dayjs/plugin/quarterOfYear");

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(quarterOfYear);

/**
 * Get the start and end date for a time period, with timezone support.
 * @param period 'today' | 'week' | 'month' | 'quarter'
 * @param tz timezone string (e.g., 'Asia/Karachi')
 */
function getPeriodRange(period: string, tz: string = "Asia/Karachi") {
  const now = dayjs().tz(tz);
  let start;
  let end;

  switch (period) {
    case "today":
      start = now.startOf("day");
      end = now.endOf("day");
      break;
    case "week":
      start = now.startOf("week");
      end = now.endOf("week");
      break;
    case "month":
      start = now.startOf("month");
      end = now.endOf("month");
      break;
    case "quarter":
      start = now.startOf("quarter");
      end = now.endOf("quarter");
      break;
    default:
      start = now.startOf("day");
      end = now.endOf("day");
  }

  // ✅ Return UTC dates
  return {
    startDate: start.utc().toDate(),
    endDate: end.utc().toDate(),
  };
}

module.exports = { getPeriodRange };

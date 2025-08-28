// src/utils/isNew.js
import { differenceInHours } from "date-fns";

export function isNew(createdAt) {
  if (!createdAt) return false;
  const now = Date.now();
  const created = new Date(createdAt).getTime();
  // Mark as new if within last 24 hours (adjust as needed)
  return now - created < 24 * 60 * 60 * 1000;
}

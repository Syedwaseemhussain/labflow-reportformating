import { useMemo } from "react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useLabSettings } from "@/hooks/useLabSettings";

dayjs.extend(utc);
dayjs.extend(timezone);

/* =========================
   Defaults (centralized)
========================= */
const DEFAULTS = {
  TIMEZONE: "Asia/Karachi",
  DATE_FORMAT: "DD/MM/YYYY",
  CURRENCY: "PKR",
  TIME_24: "HH:mm",
  TIME_12: "hh:mm A",
} as const;

export function useLabFormat() {
  const { user, hydrated: authHydrated } = useAuth();
  const labId = user?.labId;
  const qc = useQueryClient();

  // 🔹 Single source of truth (TanStack)
  const { data: settings, isFetched, isError, isLoading } = useLabSettings();

  /* =========================
     Hydration (backward compatible)
  ========================= */
  const hydrated =
    !authHydrated || !labId
      ? true
      : (isFetched || isError) && !isLoading;

  /* =========================
     Derived config (memoized)
  ========================= */
  const config = useMemo(() => {
    const is24 = settings?.timeFormat === "24hr";
    return {
      timeZone: settings?.timeZone || DEFAULTS.TIMEZONE,
      dateFormat: settings?.dateFormat || DEFAULTS.DATE_FORMAT,
      currency: settings?.currency || DEFAULTS.CURRENCY,
      timeFormat: is24 ? DEFAULTS.TIME_24 : DEFAULTS.TIME_12,
      is24Hour: is24,
    };
  }, [settings]);

  /* =========================
     Feature flags
  ========================= */

  const inventoryEnabled = settings?.inventoryEnabled ?? false;
  const sampleCollectionMode = settings?.sampleCollectionMode ?? "disabled";

  // 🔥 Compatibility layer
  const sampleCollectionEnabled = sampleCollectionMode === "basic" || sampleCollectionMode === "advanced";

  const requireReportApproval = settings?.requireReportApproval ?? false;
  const allowEditingAfterApproval = settings?.allowEditingAfterApproval ?? false;
  /* =========================
     Refresh (safe + simple)
  ========================= */
  const refresh = async () => {
    if (!labId) return;
    await qc.invalidateQueries({ queryKey: ["lab-settings", labId] });
  };

  /* =========================
     Formatters (stable)
  ========================= */
  const currencyFormatter = useMemo(
    () =>
      new Intl.NumberFormat("en", {
        style: "currency",
        currency: config.currency,
        minimumFractionDigits: 0,
      }),
    [config.currency]
  );

  const formatCurrency = (amount?: number | null) =>
    amount == null || Number.isNaN(amount)
      ? "-"
      : currencyFormatter.format(amount);

  const formatDate = (date?: Date | string | null) =>
    date
      ? dayjs(date).tz(config.timeZone).format(config.dateFormat)
      : "-";

  const formatTime = (date?: Date | string | null) =>
    date
      ? dayjs(date).tz(config.timeZone).format(config.timeFormat)
      : "-";

  const formatDateTime = (date?: Date | string | null) =>
    date
      ? dayjs(date)
        .tz(config.timeZone)
        .format(`${config.dateFormat}, ${config.timeFormat}`) // ✅ FIXED
      : "-";

  /* =========================
     Utils (kept minimal)
  ========================= */
  const getFullCollectionDateTime = (
    date?: Date | string | null,
    time?: string | null
  ) => {
    if (!date || !time) return "-";
    const [h, m] = time.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return "-";

    return dayjs(date)
      .startOf("day")
      .add(h, "hour")
      .add(m, "minute")
      .tz(config.timeZone)
      .format(`${config.dateFormat}, ${config.timeFormat}`); // ✅ FIXED
  };

  return {
    // data
    settings,
    hydrated,

    // actions
    refresh,

    // formatters
    formatCurrency,
    formatDate,
    formatTime,
    formatDateTime,
    getFullCollectionDateTime,

    // feature flags
    inventoryEnabled,
    sampleCollectionMode,
    sampleCollectionEnabled,
    requireReportApproval,
    allowEditingAfterApproval,

    // raw config (readonly usage)
    ...config,
  };
}
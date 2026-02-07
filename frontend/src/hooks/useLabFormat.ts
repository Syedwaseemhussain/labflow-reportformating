import { useEffect, useState } from "react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

dayjs.extend(utc);
dayjs.extend(timezone);

type LabSettings = {
  currency: string;
  dateFormat: string;
  timeFormat: "12hr" | "24hr";
  timeZone: string;
  settingsCompleted: boolean;
  [key: string]: any;
};


export function useLabFormat() {
  const { user, hydrated: authHydrated } = useAuth();
  const [settings, setSettings] = useState<LabSettings | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const inventoryEnabled = settings?.inventoryEnabled ?? false;
  const sampleCollectionEnabled = settings?.sampleCollectionEnabled ?? false;

  const fetchSettings = async (cacheKey: string) => {
    try {
      const res = await apiClient.get("/settings");
      setSettings(res.data);
      localStorage.setItem(cacheKey, JSON.stringify(res.data));
    } catch (err) {
      console.error("❌ Failed to fetch settings", err);
      setSettings(null);
    } finally {
      setHydrated(true);
    }
  };

  useEffect(() => {
    const cacheKey = user?.labId
      ? `labflow_settings_${user.labId}`
      : "labflow_settings";

    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        setSettings(JSON.parse(cached));
      } catch {
        console.warn("⚠️ Invalid cached settings");
      }
    }

    if (!authHydrated || !user?.labId) {
      setHydrated(true);
      return;
    }

    fetchSettings(cacheKey);
  }, [authHydrated, user?.labId]);

  const refresh = () => {
    if (!user?.labId) return;

    const cacheKey = `labflow_settings_${user.labId}`;
    fetchSettings(cacheKey);
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency: settings?.currency || "PKR",
      minimumFractionDigits: 0,
    }).format(amount);

  const formatDate = (date: Date | string) =>
    dayjs(date)
      .tz(settings?.timeZone || "Asia/Karachi")
      .format(settings?.dateFormat || "DD/MM/YYYY");

  const formatTime = (date: Date | string) =>
    dayjs(date)
      .tz(settings?.timeZone || "Asia/Karachi")
      .format(settings?.timeFormat ? "HH:mm" : "hh:mm A");

  const formatDateTime = (date: Date | string) =>
    dayjs(date)
      .tz(settings?.timeZone || "Asia/Karachi")
      .format(
        (settings?.dateFormat || "DD/MM/YYYY") +
        ", " +
        (settings?.timeFormat === "24hr" ? "HH:mm" : "hh:mm A")
      );

  // Utils:
  const getFullCollectionDateTime = (date, time) => {
    if (!date || !time) return "-";
    // date = "2025-09-04T00:00:00.000Z"
    // time = "13:17"
    // Combine to one Date object:
    const isoString = dayjs(date).format("YYYY-MM-DD") + "T" + time + ":00";
    return dayjs(isoString)
      .tz(settings?.timeZone || "Asia/Karachi")
      .format((settings?.dateFormat || "DD/MM/YYYY") + ", " +
        (settings?.timeFormat === "24hr" ? "HH:mm" : "hh:mm A"));
  };



  return {
    settings,
    hydrated,
    setSettings,
    refresh,
    formatCurrency,
    formatDate,
    formatTime,
    formatDateTime,
    inventoryEnabled,
    sampleCollectionEnabled,
    getFullCollectionDateTime,

  };
}

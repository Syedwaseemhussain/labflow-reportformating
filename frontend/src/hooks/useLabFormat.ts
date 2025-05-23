import { useEffect, useState } from "react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

// ✅ Initialize dayjs plugins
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

const SETTINGS_CACHE_KEY = "labflow_settings";

export function useLabFormat() {
  const { token, user } = useAuth();
  const [settings, setSettings] = useState<LabSettings | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const fetchSettings = async () => {
    try {
      const res = await apiClient.get("/settings", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data) {
        setSettings(res.data);
        localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(res.data));
      }
    } catch (err) {
      console.error("❌ Failed to fetch settings", err);
      setSettings(null);
    } finally {
      setHydrated(true);
    }
  };

  useEffect(() => {
    const cached = localStorage.getItem(SETTINGS_CACHE_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setSettings(parsed);
      } catch {
        console.warn("⚠️ Invalid cached settings, ignoring.");
      }
    }

    if (token && user?.labId) {
      fetchSettings();
    } else {
      setHydrated(true); // avoid blocking render
    }
  }, [token, user?.labId]);

  const refresh = () => {
    fetchSettings();
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: settings?.currency || "PKR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (date: Date | string) => {
    return dayjs(date)
      .tz(settings?.timeZone || "Asia/Karachi")
      .format(settings?.dateFormat || "DD/MM/YYYY");
  };

  const formatTime = (date: Date | string) => {
    return dayjs(date)
      .tz(settings?.timeZone || "Asia/Karachi")
      .format(settings?.timeFormat === "24hr" ? "HH:mm" : "hh:mm A");
  };

  return {
    settings,
    hydrated,
    setSettings,
    refresh,
    formatCurrency,
    formatDate,
    formatTime,
  };
}

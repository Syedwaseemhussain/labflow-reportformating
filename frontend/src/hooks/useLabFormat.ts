import { useEffect, useState } from "react";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";


// ✅ initialize plugins
dayjs.extend(utc);
dayjs.extend(timezone);

let cachedSettings: LabSettings | null = null;

type LabSettings = {
  currency: string;
  dateFormat: string;
  timeFormat: "12hr" | "24hr";
  timeZone: string; // ✅ added timezone
};

export function useLabFormat() {
    const { hydrated } = useAuth(); // ✅ wait until token is loaded
  const [settings, setSettings] = useState<LabSettings | null>(cachedSettings);

  const fetchSettings = async () => {
    try {
      const res = await apiClient.get("/settings");
      cachedSettings = {
        currency: res.data.currency || "PKR",
        dateFormat: res.data.dateFormat || "DD/MM/YYYY",
        timeFormat: res.data.timeFormat || "12hr",
        timeZone: res.data.timeZone || "Asia/Karachi", // ✅ fallback
      };
      setSettings(cachedSettings);
    } catch (err) {
      console.error("Failed to load lab settings:", err);
    }
  };

  useEffect(() => {
     if (!hydrated || !localStorage.getItem("labflow_token")) return;

     if (!cachedSettings) {
       apiClient.defaults.headers.common["Authorization"] = `Bearer ${localStorage.getItem("labflow_token")}`;
       fetchSettings();
     }

  }, [hydrated]);

  const refresh = () => {
    cachedSettings = null;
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
    formatCurrency,
    formatDate,
    formatTime,
    refresh,
  };
}

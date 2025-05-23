import axios from "axios";
import { toast } from "@/components/ui/use-toast";

export const API_BASE_URL = "http://localhost:3000";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.response.use(
  res => res,
  err => {
    const status = err.response?.status;

    if (status === 401 && window.location.pathname !== "/login") {
      console.warn("⛔ Unauthorized — clearing session.");
      localStorage.removeItem("labflow_token");
      window.location.replace("/login");
      return Promise.reject(err);
    }

    const message =
      err?.response?.data?.message ||
      err?.response?.data?.error ||
      err?.message ||
      "Something went wrong";

    // ✅ Inject this log to confirm execution
    console.log("🔥 Toast Trigger:", message);

    toast({
      variant: "destructive",
      title: "Error",
      description: Array.isArray(message) ? message.join(", ") : message,
    });

    return Promise.reject(err);
  }
);

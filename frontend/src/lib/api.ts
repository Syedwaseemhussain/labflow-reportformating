import axios from "axios";
import { toast } from "@/components/ui/use-toast";

export const API_BASE_URL = "http://localhost:3000";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});
// ✅ Attach Authorization token to every request
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("labflow_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let refreshSubscribers = [];

function onRefreshed(token) {
  refreshSubscribers.forEach(cb => cb(token));
  refreshSubscribers = [];
}

function addRefreshSubscriber(cb) {
  refreshSubscribers.push(cb);
}

apiClient.interceptors.response.use(
  res => res,
  async err => {
    const status = err.response?.status;
    const originalRequest = err.config;

    // Check if refresh_token is available and not already trying
    if (
      status === 401 &&
      !originalRequest._retry && // prevent infinite loop
      localStorage.getItem("refresh_token") &&
      window.location.pathname !== "/login"
    ) {
      if (!isRefreshing) {
        isRefreshing = true;
        try {
          const { data } = await apiClient.post("/auth/refresh-token", {
            refreshToken: localStorage.getItem("refresh_token"),
          });
          localStorage.setItem("labflow_token", data.accessToken);
          localStorage.setItem("refresh_token", data.refreshToken || localStorage.getItem("refresh_token")); // support rotation
          isRefreshing = false;
          onRefreshed(data.accessToken);
        } catch (e) {
          isRefreshing = false;
          localStorage.removeItem("labflow_token");
          localStorage.removeItem("refresh_token");
          window.location.replace("/login");
          return Promise.reject(err);
        }
      }
      // Queue the failed request and retry after refresh
      return new Promise((resolve, reject) => {
        addRefreshSubscriber(token => {
          originalRequest.headers["Authorization"] = "Bearer " + token;
          originalRequest._retry = true;
          resolve(apiClient(originalRequest));
        });
      });
    }

    const message =
      err?.response?.data?.message ||
      err?.response?.data?.error ||
      err?.message ||
      "Something went wrong";

    toast({
      variant: "destructive",
      title: "Error",
      description: Array.isArray(message) ? message.join(", ") : message,
    });

    return Promise.reject(err);
  }
);

